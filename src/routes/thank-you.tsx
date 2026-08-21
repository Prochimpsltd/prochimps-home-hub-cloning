import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, RefreshCcw, XCircle } from "lucide-react";
import { SiteShell } from "@/components/site/SiteShell";
import { finalizeStripeOrder } from "@/lib/checkout.functions";
import { formatMoney } from "@/lib/shopify";
import { markCheckoutRecovered, saveOrder } from "@/lib/supabase-data";
import { getSessionId, loadDetails } from "@/lib/checkout-prefs";
import { useCartStore } from "@/stores/cartStore";
import { trackPurchase } from "@/lib/analytics";
import { z } from "zod";


const TITLE = "Order confirmed — ProChimps";
const DESC = "Thank you for your ProChimps order. Your payment is confirmed and we are packing it.";

export const Route = createFileRoute("/thank-you")({
  validateSearch: z.object({
    payment_intent: z.string().optional(),
    redirect_status: z.string().optional(),
    cod: z.coerce.string().optional(),
  }),
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ThankYouPage,
});

type StripeOrder = Awaited<ReturnType<typeof finalizeStripeOrder>>;

function ThankYouPage() {
  const {
    payment_intent: paymentIntentId,
    redirect_status: redirectStatus,
    cod,
  } = Route.useSearch();
  const isCod = cod === "1";
  const finalize = useServerFn(finalizeStripeOrder);
  const clearCart = useCartStore((s) => s.clear);
  const saved = useRef(false);

  const [codOrder, setCodOrder] = useState<StripeOrder | null>(null);
  const [codLookupDone, setCodLookupDone] = useState(false);
  useEffect(() => {
    if (!isCod) return;
    try {
      const raw = window.sessionStorage.getItem("prochimps.cod.order");
      if (raw) setCodOrder(JSON.parse(raw) as StripeOrder);
    } catch {
      /* ignore */
    } finally {
      setCodLookupDone(true);
    }
  }, [isCod]);

  const {
    data: stripeData,
    isLoading: stripeLoading,
    isError,
  } = useQuery({
    queryKey: ["stripe-order", paymentIntentId],
    enabled: Boolean(paymentIntentId) && !isCod,
    staleTime: Infinity,
    retry: 1,
    queryFn: () => finalize({ data: { paymentIntentId: paymentIntentId! } }),
  });

  const data = isCod ? codOrder : stripeData;
  const isLoading = isCod ? !codLookupDone : stripeLoading;
  // A payment only counts when Stripe actually collected money. Anything else is
  // treated as unsuccessful: no order is marked paid and nothing is sent to Shopify.
  const failed = isCod
    ? codLookupDone && codOrder === null
    : !paymentIntentId ||
      redirectStatus === "failed" ||
      isError ||
      !stripeData ||
      stripeData.paymentStatus === "pending" ||
      stripeData.amountPaid <= 0;

  useEffect(() => {
    if (isCod || !stripeData || failed || saved.current) return;
    const data = stripeData;
    saved.current = true;
    const d = loadDetails();
    void saveOrder({
      order_number: data.orderNumber,
      email: data.email,
      customer_name: data.customerName,
      phone: data.phone,
      total_amount: data.total,
      amount_paid: data.amountPaid,
      currency: data.currency,
      payment_status: data.paymentStatus,
      stripe_payment_intent: paymentIntentId ?? null,
      shopify_order_id: data.shopifyOrderId ?? undefined,
      shopify_sync_error: data.syncError ?? null,
      session_id: getSessionId(),
      address: {
        building: d.building,
        street: d.street,
        area: d.area,
        postcode: d.postcode,
        country: "Malta",
        notes: d.notes,
      },
      items: data.items,
    }).catch(() => undefined);
    void markCheckoutRecovered(getSessionId());
    clearCart();
  }, [stripeData, isCod, failed, paymentIntentId, clearCart]);

  // Track purchase once when a successful order is confirmed.
  const purchaseTracked = useRef(false);
  useEffect(() => {
    if (failed || isLoading || !data || purchaseTracked.current) return;
    purchaseTracked.current = true;
    trackPurchase({
      orderNumber: data.orderNumber,
      value: data.total,
      currency: data.currency,
      tax: data.taxAmount,
      delivery: data.deliveryFee,
      items: data.items.map((it) => ({
        id: it.variantId ?? it.title,
        name: it.title,
        price: it.quantity > 0 ? it.total / it.quantity : it.total,
        quantity: it.quantity,
      })),
    });
  }, [data, failed, isLoading]);



  return (
    <SiteShell crumbs={[{ label: "Order confirmation" }]}>
      <section className="animate-fade-in bg-background p-6 text-center shadow-card sm:p-10">
        {isLoading ? (
          <>
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-brand" aria-hidden />
            <p className="mt-3 text-sm text-muted-foreground">
              {isCod ? "Confirming your order…" : "Confirming your payment…"}
            </p>
          </>
        ) : failed || !data ? (
          <>
            <XCircle className="mx-auto h-14 w-14 animate-scale-in text-destructive" aria-hidden />
            <h1 className="mt-4 text-2xl font-black sm:text-3xl">
              {isCod ? "Order confirmation unavailable" : "Payment unsuccessful"}
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              {isCod
                ? "We couldn't retrieve the confirmation for this cash-on-delivery order. Please return to checkout and try again."
                : "Your payment did not go through, so no order was created and you have not been charged. Your cart is still saved — please try again with another card or choose cash on delivery."}
            </p>
            {!isCod && (
              <p className="mx-auto mt-3 flex max-w-md items-center gap-2 rounded-lg bg-surface px-3 py-2 text-left text-xs text-muted-foreground">
                <AlertTriangle className="h-4 w-4 shrink-0 text-destructive" aria-hidden />
                Nothing was sent to our warehouse and the order is not marked as paid.
              </p>
            )}
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <Link
                to="/checkout"
                className="rounded-full bg-brand-gradient px-6 py-2.5 text-sm font-black text-brand-foreground"
              >
                <RefreshCcw className="mr-1.5 inline h-4 w-4" aria-hidden />
                {isCod ? "Return to checkout" : "Retry payment"}
              </Link>
              <Link
                to="/cart"
                className="rounded-full border border-border px-6 py-2.5 text-sm font-bold hover:bg-surface"
              >
                Back to cart
              </Link>
            </div>
          </>
        ) : (
          <>
            <CheckCircle2 className="mx-auto h-14 w-14 animate-scale-in text-brand" aria-hidden />
            <h1 className="mt-4 text-3xl font-black">
              {isCod
                ? "Order placed — pay on delivery"
                : data.paymentStatus === "paid"
                  ? "Thank you — order confirmed"
                  : "Order received"}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Order <span className="font-bold text-foreground">{data.orderNumber}</span> ·{" "}
              {isCod ? "confirmation sent to" : "a receipt is on its way to"} {data.email}
            </p>
            {isCod && (
              <p className="mx-auto mt-3 max-w-md rounded-lg bg-surface px-3 py-2 text-xs font-bold">
                Have {formatMoney(data.total, data.currency)} in cash ready — the courier calls
                before arriving.
              </p>
            )}
            {!isCod && data.paymentStatus === "partially_paid" && (
              <p className="mx-auto mt-3 max-w-md rounded-lg bg-surface px-3 py-2 text-xs font-bold">
                Partially paid — {formatMoney(data.amountPaid, data.currency)} of{" "}
                {formatMoney(data.total, data.currency)} received.
              </p>
            )}
            {!data.shopifySynced && !isCod && (
              <p className="mx-auto mt-3 flex max-w-md items-center gap-2 rounded-lg bg-surface px-3 py-2 text-left text-xs text-muted-foreground">
                <AlertTriangle className="h-4 w-4 shrink-0 text-brand" aria-hidden />
                Your payment is safe. Our team is finalising the order in the warehouse system.
              </p>
            )}

            <ul className="mx-auto mt-6 max-w-md divide-y divide-border text-left">
              {data.items.map((it, i) => (
                <li key={i} className="flex items-start justify-between gap-3 py-2.5">
                  <span className="text-sm">
                    {it.title}
                    <span className="text-muted-foreground"> × {it.quantity}</span>
                  </span>
                  <span className="text-sm font-bold">{formatMoney(it.total, data.currency)}</span>
                </li>
              ))}
            </ul>
            <p className="mx-auto mt-3 flex max-w-md items-center justify-between text-sm text-muted-foreground">
              <span>Delivery</span>
              <span>
                {data.deliveryFee > 0 ? formatMoney(data.deliveryFee, data.currency) : "FREE"}
              </span>
            </p>
            <p className="mx-auto flex max-w-md items-center justify-between text-sm text-muted-foreground">
              <span>VAT (18%) included</span>
              <span>{formatMoney(data.taxAmount, data.currency)}</span>
            </p>
            <p className="mx-auto mt-3 flex max-w-md items-center justify-between text-base font-black">
              <span>{isCod ? "Pay on delivery" : "Total paid"}</span>
              <span className="text-deal">
                {formatMoney(isCod ? data.total : data.amountPaid, data.currency)}
              </span>
            </p>

            <div className="mt-7 flex flex-wrap justify-center gap-2">
              <Link
                to="/departments"
                className="rounded-full bg-brand-gradient px-6 py-2.5 text-sm font-bold text-brand-foreground"
              >
                Continue shopping
              </Link>
            </div>
          </>
        )}
      </section>
    </SiteShell>
  );
}
