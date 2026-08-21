import {
  ExpressCheckoutElement,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Loader2, Lock } from "lucide-react";
import { createPaymentIntent } from "@/lib/checkout.functions";
import { pixelAddPaymentInfo } from "@/lib/pixel";

export type PaymentPayload = {
  cartId: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  building: string;
  street: string;
  area: string;
  postcode?: string;
  country: string;
  notes?: string;
};

export function CheckoutPayment({
  buildPayload,
  amountLabel,
  amount,
  currency = "EUR",
  items = [],
}: {
  buildPayload: () => PaymentPayload | null;
  amountLabel: string;
  amount?: number;
  currency?: string;
  items?: Array<{ id: string; quantity: number; price: number }>;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const start = useServerFn(createPaymentIntent);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pay() {
    if (!stripe || !elements || busy) return;
    const payload = buildPayload();
    if (!payload) return;
    setBusy(true);
    setError(null);
    pixelAddPaymentInfo({ value: amount ?? 0, currency, items });
    try {
      const submit = await elements.submit();
      if (submit.error) {
        setError(submit.error.message ?? "Please check your payment details.");
        setBusy(false);
        return;
      }
      const { clientSecret } = await start({ data: payload });
      if (!clientSecret) throw new Error("Payment could not be started");
      const result = await stripe.confirmPayment({
        elements,
        clientSecret,
        confirmParams: {
          return_url: `${window.location.origin}/thank-you`,
          // Billing details are collected by our own form (fields: "never"),
          // so Stripe needs them passed explicitly here.
          payment_method_data: {
            billing_details: {
              name: `${payload.firstName} ${payload.lastName}`.trim(),
              email: payload.email,
              phone: payload.phone,
              address: {
                line1: `${payload.building} ${payload.street}`.trim(),
                city: payload.area,
                postal_code: payload.postcode || "",
                country: "MT",
              },
            },
          },
        },
      });

      if (result.error) {
        setError(result.error.message ?? "Payment failed. Please try another method.");
        setBusy(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment could not be started.");
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Wallets first — Apple Pay on iOS/Safari, Google Pay on Android/Chrome. */}
      <ExpressCheckoutElement
        options={{ buttonHeight: 48, layout: { maxColumns: 1, maxRows: 2 } }}
        onConfirm={() => void pay()}
        onClick={({ resolve }) => resolve({})}
      />

      <PaymentElement
        options={{
          layout: { type: "accordion", defaultCollapsed: false, radios: "always", spacedAccordionItems: false },
          wallets: { applePay: "never", googlePay: "never" },
          fields: { billingDetails: { address: "never", email: "never", name: "never", phone: "never" } },
        }}
      />

      {error && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={() => void pay()}
        disabled={busy}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-gradient py-3.5 text-base font-black text-brand-foreground shadow-card transition-transform hover:opacity-95 active:scale-[0.98] disabled:opacity-60"
      >
        {busy ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Processing…
          </>
        ) : (
          <>
            <Lock className="h-4 w-4" aria-hidden /> Pay {amountLabel}
          </>
        )}
      </button>
      <p className="text-center text-[11px] text-muted-foreground">
        Payments are processed by Stripe. ProChimps never sees your card details.
      </p>
    </div>
  );
}
