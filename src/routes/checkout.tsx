import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Elements } from "@stripe/react-stripe-js";
import { loadStripe, type Stripe } from "@stripe/stripe-js";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  Banknote,
  Check,
  ChevronDown,
  CreditCard,
  Loader2,
  Lock,
  Minus,
  Phone,
  Plus,
  ShieldCheck,
  Truck,
  X,
} from "lucide-react";
import { SiteShell } from "@/components/site/SiteShell";
import { AreaCombobox } from "@/components/site/AreaCombobox";
import { PhoneField } from "@/components/site/PhoneField";
import { CheckoutPayment, type PaymentPayload } from "@/components/site/CheckoutPayment";
import { getStripeConfig, placeCashOnDeliveryOrder } from "@/lib/checkout.functions";
import {
  EMPTY_DETAILS,
  getSessionId,
  loadDetails,
  saveDetails,
  toE164,
  type CheckoutDetails,
} from "@/lib/checkout-prefs";
import { postcodeFor } from "@/lib/malta-localities";
import { formatMoney } from "@/lib/shopify";
import { computeTotals, DELIVERY_FEE, FREE_DELIVERY_FROM } from "@/lib/order-totals";
import { markCheckoutRecovered, saveOrder, trackAbandonedCheckout } from "@/lib/supabase-data";
import { useCartStore } from "@/stores/cartStore";
import { trackBeginCheckout } from "@/lib/analytics";
import { pixelAddPaymentInfo, setPixelUserData } from "@/lib/pixel";


const TITLE = "Secure checkout — ProChimps";
const DESC =
  "One-page secure checkout: delivery details across Malta, card, Apple Pay, Google Pay or cash on delivery.";

export const Route = createFileRoute("/checkout")({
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
  component: CheckoutPage,
});

const field =
  "w-full rounded-xl border border-border bg-background px-3.5 py-3 text-[15px] outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-brand focus:ring-2 focus:ring-brand/25";
const label = "mb-1.5 block text-xs font-bold uppercase tracking-wide text-muted-foreground";

let stripePromise: Promise<Stripe | null> | null = null;
function getStripe(key: string) {
  if (!stripePromise) stripePromise = loadStripe(key);
  return stripePromise;
}

/** Amazon-style numbered section heading. */
function StepHeading({
  n,
  title,
  done,
  hint,
}: {
  n: number;
  title: string;
  done?: boolean;
  hint?: string;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <span
        className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[12px] font-black ${
          done ? "bg-brand text-brand-foreground" : "bg-foreground text-background"
        }`}
      >
        {done ? <Check className="h-3.5 w-3.5" aria-hidden /> : n}
      </span>
      <div className="min-w-0">
        <h2 className="text-lg font-black leading-6">{title}</h2>
        {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      </div>
    </div>
  );
}


function CheckoutPage() {
  const cart = useCartStore((s) => s.cart);
  const ready = useCartStore((s) => s.ready);
  const setLineQty = useCartStore((s) => s.setLineQty);
  const cartBusy = useCartStore((s) => s.busy);
  const clearCart = useCartStore((s) => s.clear);
  const config = useServerFn(getStripeConfig);
  const codOrder = useServerFn(placeCashOnDeliveryOrder);
  const navigate = useNavigate();

  const { data: stripeConfig } = useQuery({
    queryKey: ["stripe-config"],
    queryFn: () => config(),
    staleTime: Infinity,
  });

  const [details, setDetails] = useState<CheckoutDetails>(EMPTY_DETAILS);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [method, setMethod] = useState<"online" | "cod">("online");
  const [codBusy, setCodBusy] = useState(false);
  const [codError, setCodError] = useState<string | null>(null);
  const [postcodeEdited, setPostcodeEdited] = useState(false);
  const hydrated = useRef(false);

  useEffect(() => {
    setDetails(loadDetails());
    hydrated.current = true;
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    const t = setTimeout(() => saveDetails(details), 300);
    return () => clearTimeout(t);
  }, [details]);

  const set = <K extends keyof CheckoutDetails>(k: K, v: CheckoutDetails[K]) =>
    setDetails((d) => ({ ...d, [k]: v }));

  const lines = cart?.lines ?? [];
  const currency = cart?.currency ?? "EUR";
  const totals = computeTotals({
    subtotal: cart?.subtotal ?? 0,
    total: cart?.total ?? cart?.subtotal ?? 0,
    tax: cart?.tax ?? null,
    currency: cart?.currency ?? "EUR",
  });
  const total = totals.grandTotal;

  // Track begin_checkout once when the cart is ready.
  const trackedBeginCheckout = useRef(false);
  useEffect(() => {
    if (!cart || lines.length === 0 || trackedBeginCheckout.current) return;
    trackedBeginCheckout.current = true;
    trackBeginCheckout({
      value: total,
      currency: cart.currency,
      items: lines.map((l) => ({
        id: l.variantId,
        name: l.title,
        price: l.price,
        quantity: l.quantity,
        category: l.variantTitle,
      })),
    });
  }, [cart, lines, total, currency]);

  // Save an abandoned-checkout snapshot as the customer fills the form.
  useEffect(() => {
    if (!hydrated.current || !cart?.id || lines.length === 0) return;
    if (!details.email.trim() && !details.phoneLocal.trim()) return;
    const t = setTimeout(() => {
      void trackAbandonedCheckout({
        session_id: getSessionId(),
        cart_id: cart.id,
        email: details.email.trim() || null,
        phone: details.phoneLocal ? toE164(details.phoneLocal, details.dialCode || "+356") : null,
        customer_name: `${details.firstName} ${details.lastName}`.trim() || null,
        address: {
          building: details.building,
          street: details.street,
          area: details.area,
          postcode: details.postcode,
        },
        items: lines.map((l) => ({ title: l.title, quantity: l.quantity })),
        total_amount: total,
        currency,
        stage: method === "cod" ? "cash-on-delivery" : "payment",
        shopify_checkout_url: cart.checkoutUrl ?? null,
      });
    }, 1200);
    return () => clearTimeout(t);
  }, [details, cart?.id, cart?.checkoutUrl, lines, total, currency, method]);

  const itemCount = lines.reduce((n, l) => n + l.quantity, 0);

  const contactDone =
    /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(details.email.trim()) &&
    Boolean(details.firstName.trim()) &&
    Boolean(details.lastName.trim()) &&
    details.phoneLocal.replace(/\D/g, "").length >= 6;
  const addressDone =
    Boolean(details.building.trim()) &&
    details.street.trim().length >= 2 &&
    details.area.trim().length >= 2;
  const step: 1 | 2 | 3 = !contactDone ? 1 : !addressDone ? 2 : 3;

  const buildPayload = (): PaymentPayload | null => {
    const next: Record<string, string> = {};
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(details.email.trim()))
      next["email"] = "Enter a valid email";
    if (!details.firstName.trim()) next["firstName"] = "Required";
    if (!details.lastName.trim()) next["lastName"] = "Required";
    if (details.phoneLocal.replace(/\D/g, "").length < 6)
      next["phoneLocal"] = "Enter your phone number";
    if (details.dialCode.replace(/\D/g, "").length < 1) next["phoneLocal"] = "Enter a country code";
    if (!details.building.trim()) next["building"] = "Required";
    if (details.street.trim().length < 2) next["street"] = "Required";
    if (details.area.trim().length < 2) next["area"] = "Required";
    setErrors(next);
    if (Object.keys(next).length > 0 || !cart?.id) {
      document
        .getElementById("delivery-details")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
      return null;
    }
    // Feed Meta advanced matching / Conversions API with the real customer data.
    setPixelUserData({
      email: details.email.trim(),
      phone: toE164(details.phoneLocal, details.dialCode || "+356"),
      firstName: details.firstName.trim(),
      lastName: details.lastName.trim(),
      city: details.area.trim(),
      zip: details.postcode.trim(),
      country: "mt",
      externalId: getSessionId(),
    });
    return {
      cartId: cart.id,
      email: details.email.trim(),
      firstName: details.firstName.trim(),
      lastName: details.lastName.trim(),
      phone: toE164(details.phoneLocal, details.dialCode || "+356"),
      building: details.building.trim(),
      street: details.street.trim(),
      area: details.area.trim(),
      ...(details.postcode.trim() ? { postcode: details.postcode.trim() } : {}),
      country: "Malta",
      ...(details.notes.trim() ? { notes: details.notes.trim() } : {}),
    };
  };


  async function payOnDelivery() {
    if (codBusy) return;
    const payload = buildPayload();
    if (!payload) return;
    pixelAddPaymentInfo({
      value: total,
      currency,
      items: lines.map((l) => ({ id: l.variantId, quantity: l.quantity, price: l.price })),
    });
    setCodBusy(true);
    setCodError(null);
    try {
      const order = await codOrder({ data: payload });
      try {
        window.sessionStorage.setItem("prochimps.cod.order", JSON.stringify(order));
      } catch {
        /* ignore */
      }
      void saveOrder({
        order_number: order.orderNumber,
        email: order.email,
        customer_name: order.customerName,
        phone: order.phone,
        total_amount: order.total,
        amount_paid: 0,
        currency: order.currency,
        payment_status: "cod_pending",
        shopify_order_id: order.shopifyOrderId ?? undefined,
        shopify_sync_error: order.syncError ?? null,
        session_id: getSessionId(),
        address: {
          building: details.building,
          street: details.street,
          area: details.area,
          postcode: details.postcode,
          country: "Malta",
          notes: details.notes,
        },
        items: order.items,
      }).catch(() => undefined);
      void markCheckoutRecovered(getSessionId());
      clearCart();
      void navigate({ to: "/thank-you", search: { cod: "1" } });
    } catch (err) {
      setCodError(
        err instanceof Error ? err.message : "We couldn't place your order. Please try again.",
      );
    } finally {
      setCodBusy(false);
    }
  }

  const elementsOptions = useMemo(
    () => ({
      mode: "payment" as const,
      amount: Math.max(Math.round(total * 100), 100),
      currency: (currency || "EUR").toLowerCase(),
      paymentMethodCreation: "manual" as const,
      appearance: {
        theme: "stripe" as const,
        variables: {
          colorPrimary: "#f0761a",
          borderRadius: "12px",
          fontFamily: "inherit",
          fontSizeBase: "15px",
        },
      },
    }),
    [total, currency],
  );

  if (ready && lines.length === 0) {
    return (
      <SiteShell crumbs={[{ label: "Checkout" }]}>
        <section className="bg-background p-10 text-center shadow-card">
          <h1 className="text-2xl font-black">Nothing to check out</h1>
          <p className="mt-2 text-sm text-muted-foreground">Your cart is empty.</p>
          <Link
            to="/deals"
            className="mt-5 inline-block rounded-full bg-brand-gradient px-6 py-2.5 text-sm font-bold text-brand-foreground"
          >
            Shop today's deals
          </Link>
        </section>
      </SiteShell>
    );
  }

  const summaryList = (
    <ul className="space-y-3">
      {lines.map((l) => (
        <li key={l.id} className="flex gap-3 rounded-xl border border-border p-2.5">
          <img
            src={l.image ?? ""}
            alt={l.title}
            loading="lazy"
            className="h-16 w-16 shrink-0 rounded-lg bg-surface object-contain"
          />
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 text-[13px] font-bold leading-snug">{l.title}</p>
            {l.variantTitle && l.variantTitle !== "Default Title" && (
              <p className="text-xs text-muted-foreground">{l.variantTitle}</p>
            )}
            <div className="mt-2 flex items-center gap-3">
              <div className="flex items-center gap-1 rounded-full border border-border">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={cartBusy || l.quantity <= 1}
                  onClick={() => void setLineQty(l.id, l.quantity - 1)}
                  className="grid h-7 w-7 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden />
                </button>
                <span className="min-w-5 text-center text-[13px] font-black">{l.quantity}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={cartBusy}
                  onClick={() => void setLineQty(l.id, l.quantity + 1)}
                  className="grid h-7 w-7 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-surface disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden />
                </button>
              </div>
              <span className="ml-auto text-sm font-black">
                {formatMoney(l.lineTotal, l.currency)}
              </span>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );

  const totalsRows = (
    <div className="text-sm">
      <div className="flex justify-between">
        <span>Items ({itemCount})</span>
        <span>{formatMoney(totals.goods, currency)}</span>
      </div>
      <div className="mt-1 flex justify-between">
        <span>Delivery</span>
        {totals.freeDelivery ? (
          <span className="font-bold text-brand">FREE</span>
        ) : (
          <span>{formatMoney(totals.delivery, currency)}</span>
        )}
      </div>
      {!totals.freeDelivery && (
        <p className="mt-1 text-[11px] text-muted-foreground">
          Add {formatMoney(FREE_DELIVERY_FROM - totals.goods, currency)} more for FREE delivery —
          orders under {formatMoney(FREE_DELIVERY_FROM, currency)} carry a{" "}
          {formatMoney(DELIVERY_FEE, currency)} delivery fee.
        </p>
      )}
      <div className="mt-2 flex items-baseline justify-between border-t border-border pt-2">
        <span className="font-bold">Order total</span>
        <span className="text-xl font-black text-deal">{formatMoney(total, currency)}</span>
      </div>
      <p className="mt-1 flex justify-between text-xs text-muted-foreground">
        <span>Includes VAT (18%)</span>
        <span>{formatMoney(totals.tax, currency)}</span>
      </p>
    </div>
  );

  const paymentMethods = (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setMethod("online")}
          aria-pressed={method === "online"}
          className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition-all ${
            method === "online"
              ? "border-brand bg-brand/5 ring-2 ring-brand/25"
              : "border-border hover:bg-surface"
          }`}
        >
          <CreditCard className="mt-0.5 h-5 w-5 text-brand" aria-hidden />
          <span className="min-w-0">
            <span className="block text-sm font-black">Pay online</span>
            <span className="block text-xs text-muted-foreground">
              Card, Apple&nbsp;Pay, Google&nbsp;Pay, Link
            </span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMethod("cod")}
          aria-pressed={method === "cod"}
          className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition-all ${
            method === "cod"
              ? "border-brand bg-brand/5 ring-2 ring-brand/25"
              : "border-border hover:bg-surface"
          }`}
        >
          <Banknote className="mt-0.5 h-5 w-5 text-brand" aria-hidden />
          <span className="min-w-0">
            <span className="block text-sm font-black">Cash on delivery</span>
            <span className="block text-xs text-muted-foreground">
              Pay the courier at your door
            </span>
          </span>
        </button>
      </div>

      {method === "online" ? (
        <div className="animate-fade-in">
          {stripeConfig?.publishableKey ? (
            <Elements stripe={getStripe(stripeConfig.publishableKey)} options={elementsOptions}>
              <CheckoutPayment
                buildPayload={buildPayload}
                amountLabel={formatMoney(total, currency)}
                amount={total}
                currency={currency}
                items={lines.map((l) => ({
                  id: l.variantId,
                  quantity: l.quantity,
                  price: l.price,
                }))}
              />
            </Elements>
          ) : stripeConfig ? (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
              Online payments are not configured yet. You can still order with cash on delivery.
            </p>
          ) : (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading payment options…
            </div>
          )}
        </div>
      ) : (
        <div className="animate-fade-in space-y-3">
          <p className="rounded-xl bg-surface px-3.5 py-3 text-xs text-muted-foreground">
            Have <span className="font-bold text-foreground">{formatMoney(total, currency)}</span>{" "}
            ready in cash. The courier calls before arriving and payment is collected on delivery.
          </p>
          {codError && (
            <p
              role="alert"
              className="rounded-lg bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive"
            >
              {codError}
            </p>
          )}
          <button
            type="button"
            onClick={() => void payOnDelivery()}
            disabled={codBusy}
            className="flex w-full items-center justify-center gap-2 rounded-full border-2 border-foreground py-3.5 text-base font-black transition-transform hover:bg-surface active:scale-[0.98] disabled:opacity-60"
          >
            {codBusy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Placing your order…
              </>
            ) : (
              <>
                <Banknote className="h-4 w-4" aria-hidden /> Cash on delivery ·{" "}
                {formatMoney(total, currency)}
              </>
            )}
          </button>
        </div>
      )}
      <p className="text-center text-[11px] text-muted-foreground">
        By placing the order you agree to our terms and delivery policy.
      </p>
    </div>
  );

  return (
    <SiteShell crumbs={[{ label: "Cart", to: "/cart" }, { label: "Checkout" }]}>
      {/* Secure checkout bar */}
      <section className="mb-3 flex items-center gap-3 bg-background px-3 py-3 shadow-card">
        <Link
          to="/cart"
          aria-label="Back to cart"
          className="grid h-9 w-9 place-items-center rounded-full transition-colors hover:bg-surface"
        >
          <ArrowLeft className="h-4.5 w-4.5" aria-hidden />
        </Link>
        <h1 className="flex flex-1 items-center justify-center gap-2 text-base font-black sm:text-lg">
          <Lock className="h-4 w-4 text-brand" aria-hidden /> Secure checkout
        </h1>
        <Link
          to="/"
          aria-label="Leave checkout"
          className="grid h-9 w-9 place-items-center rounded-full transition-colors hover:bg-surface"
        >
          <X className="h-4.5 w-4.5" aria-hidden />
        </Link>
      </section>

      <section className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 bg-background px-4 py-3 text-xs shadow-card">
        <span className={step > 1 ? "font-bold text-brand" : "font-bold"}>1 Contact</span>
        <span className="text-muted-foreground" aria-hidden>
          ›
        </span>
        <span className={step > 2 ? "font-bold text-brand" : step === 2 ? "font-bold" : "text-muted-foreground"}>
          2 Delivery address
        </span>
        <span className="text-muted-foreground" aria-hidden>
          ›
        </span>
        <span className={step === 3 ? "font-bold" : "text-muted-foreground"}>3 Payment</span>
      </section>


      {/* Mobile: items + quantities first */}
      <section className="mb-3 bg-background shadow-card lg:hidden">
        <button
          type="button"
          onClick={() => setSummaryOpen((o) => !o)}
          aria-expanded={summaryOpen}
          className="flex w-full items-center gap-2 px-4 py-3 text-left"
        >
          <span className="text-sm font-bold">
            {itemCount} item{itemCount === 1 ? "" : "s"} in your order
          </span>
          <ChevronDown
            className={`h-4 w-4 text-muted-foreground transition-transform ${summaryOpen ? "rotate-180" : ""}`}
            aria-hidden
          />
          <span className="ml-auto text-base font-black text-deal">
            {formatMoney(total, currency)}
          </span>
        </button>
        <div className="border-t border-border p-3">
          <div className="mb-3 rounded-xl bg-surface p-3">{totalsRows}</div>
          {summaryOpen ? (
            <div className="animate-fade-in">{summaryList}</div>
          ) : (
            <ul className="flex gap-2 overflow-x-auto">
              {lines.map((l) => (
                <li key={l.id} className="relative shrink-0">
                  <img
                    src={l.image ?? ""}
                    alt={l.title}
                    loading="lazy"
                    className="h-14 w-14 rounded-lg bg-surface object-contain"
                  />
                  <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-foreground px-1 text-[11px] font-black text-background">
                    {l.quantity}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-3">
          <section
            id="delivery-details"
            className="animate-fade-in bg-background p-4 shadow-card sm:p-6"
          >
            <StepHeading
              n={1}
              title="Contact"
              done={contactDone}
              hint="Saved on this device, so you never type it twice."
            />


            <div className="mt-4 space-y-4">
              <div>
                <label className={label} htmlFor="email">
                  Email — receipt &amp; order updates
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={details.email}
                  onChange={(e) => set("email", e.target.value)}
                  placeholder="you@example.com"
                  className={field}
                />
                {errors["email"] && (
                  <p className="mt-1 text-xs font-bold text-destructive">{errors["email"]}</p>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className={label} htmlFor="firstName">
                    First name
                  </label>
                  <input
                    id="firstName"
                    autoComplete="given-name"
                    value={details.firstName}
                    onChange={(e) => set("firstName", e.target.value)}
                    className={field}
                  />
                  {errors["firstName"] && (
                    <p className="mt-1 text-xs font-bold text-destructive">{errors["firstName"]}</p>
                  )}
                </div>
                <div>
                  <label className={label} htmlFor="lastName">
                    Last name
                  </label>
                  <input
                    id="lastName"
                    autoComplete="family-name"
                    value={details.lastName}
                    onChange={(e) => set("lastName", e.target.value)}
                    className={field}
                  />
                  {errors["lastName"] && (
                    <p className="mt-1 text-xs font-bold text-destructive">{errors["lastName"]}</p>
                  )}
                </div>
              </div>

              <div>
                <label className={label} htmlFor="phone">
                  Mobile number
                </label>
                <PhoneField
                  dialCode={details.dialCode}
                  onDialCode={(v) => set("dialCode", v)}
                  value={details.phoneLocal}
                  onChange={(v) => set("phoneLocal", v)}
                  error={errors["phoneLocal"]}
                />
                <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Phone className="h-3.5 w-3.5" aria-hidden /> The courier calls before delivery —
                  no marketing, ever.
                </p>
              </div>
            </div>
          </section>

          <section className="animate-fade-in bg-background p-4 shadow-card sm:p-6">
            <StepHeading
              n={2}
              title="Delivery address"
              done={addressDone}
              hint="Malta & Gozo — free delivery on every order."
            />

            <div className="mt-4 space-y-4">
              <div className="grid gap-3 sm:grid-cols-[150px_minmax(0,1fr)]">
                <div>
                  <label className={label} htmlFor="building">
                    House / building no.
                  </label>
                  <input
                    id="building"
                    value={details.building}
                    onChange={(e) => set("building", e.target.value)}
                    placeholder="Flat 3, Sunrise Court"
                    className={field}
                  />
                  {errors["building"] && (
                    <p className="mt-1 text-xs font-bold text-destructive">{errors["building"]}</p>
                  )}
                </div>
                <div>
                  <label className={label} htmlFor="street">
                    Street
                  </label>
                  <input
                    id="street"
                    autoComplete="address-line1"
                    value={details.street}
                    onChange={(e) => set("street", e.target.value)}
                    placeholder="Triq San Pawl"
                    className={field}
                  />
                  {errors["street"] && (
                    <p className="mt-1 text-xs font-bold text-destructive">{errors["street"]}</p>
                  )}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_160px]">
                <div>
                  <label className={label} htmlFor="area">
                    Area / locality
                  </label>
                  <AreaCombobox
                    id="area"
                    value={details.area}
                    onChange={(v) => {
                      // Typing a known locality keeps the post code in sync,
                      // unless the customer edited it themselves.
                      const match = postcodeFor(v);
                      setDetails((d) => ({
                        ...d,
                        area: v,
                        postcode: !postcodeEdited && match ? match : d.postcode,
                      }));
                    }}
                    onPick={(l) => {
                      setPostcodeEdited(false);
                      setDetails((d) => ({ ...d, area: l.name, postcode: l.postcode }));
                    }}
                    className={field}
                  />
                  {errors["area"] && (
                    <p className="mt-1 text-xs font-bold text-destructive">{errors["area"]}</p>
                  )}
                </div>
                <div>
                  <label className={label} htmlFor="postcode">
                    Post code <span className="font-medium normal-case">(optional)</span>
                  </label>
                  <input
                    id="postcode"
                    autoComplete="postal-code"
                    value={details.postcode}
                    onChange={(e) => {
                      setPostcodeEdited(true);
                      set("postcode", e.target.value.toUpperCase());
                    }}
                    placeholder="SPB 2500"
                    className={field}
                  />
                </div>
              </div>

              <div>
                <label className={label} htmlFor="notes">
                  Delivery note <span className="font-medium normal-case">(optional)</span>
                </label>
                <textarea
                  id="notes"
                  rows={2}
                  value={details.notes}
                  onChange={(e) => set("notes", e.target.value)}
                  placeholder="Ring the top bell, deliver after 5pm…"
                  className={field}
                />
              </div>
            </div>
          </section>

          <section className="animate-fade-in bg-background p-4 shadow-card sm:p-6">
            <StepHeading
              n={3}
              title="Payment method"
              hint="Encrypted checkout — card details are handled by Stripe."
            />
            <div className="mt-4">{paymentMethods}</div>
            <ul className="mt-4 flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
              {["Visa", "Mastercard", "Amex", "Apple Pay", "Google Pay", "Link", "Cash"].map(
                (b) => (
                  <li key={b} className="rounded-md border border-border px-2 py-1">
                    {b}
                  </li>
                ),
              )}
            </ul>
          </section>
        </div>

        <aside className="hidden self-start space-y-3 lg:sticky lg:top-40 lg:block">
          {/* Amazon-style order box */}
          <div className="rounded-lg border-2 border-brand/40 bg-background p-4 shadow-card">
            <p className="text-lg font-black">Order total</p>
            <p className="mt-1 text-2xl font-black text-deal">{formatMoney(total, currency)}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {itemCount} item{itemCount === 1 ? "" : "s"} · VAT included ·{" "}
              {totals.freeDelivery
                ? "FREE delivery to Malta & Gozo"
                : `${formatMoney(totals.delivery, currency)} delivery`}
            </p>
            <p className="mt-3 text-xs text-muted-foreground">
              Complete the payment step on the left to place your order. You are only charged once
              the payment succeeds.
            </p>
          </div>

          <div className="bg-background p-4 shadow-card">
            <h2 className="text-lg font-bold">Order summary</h2>
            <div className="mt-3">{summaryList}</div>
            <div className="mt-4 border-t border-border pt-3">{totalsRows}</div>

            <ul className="mt-4 space-y-2 text-xs text-muted-foreground">
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-brand" aria-hidden /> Secure Stripe payment
              </li>
              <li className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-brand" aria-hidden /> Malta &amp; Gozo delivery
              </li>
              <li className="flex items-center gap-2">
                <BadgeCheck className="h-4 w-4 text-brand" aria-hidden /> Genuine warranty on every
                item
              </li>
            </ul>
          </div>
        </aside>

      </div>
    </SiteShell>
  );
}
