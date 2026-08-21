import Stripe from "stripe";

import { cartFetch } from "./shopify-cart";
import { createShopifyOrder } from "./shopify-admin.server";
import { computeTotals } from "./order-totals";

/** Worker-safe Stripe client (fetch based, no Node http). */
function stripeClient() {
  const key = process.env["STRIPE_SECRET_KEY"];
  if (!key) throw new Error("Stripe is not configured");
  return new Stripe(key, {
    httpClient: Stripe.createFetchHttpClient(),
  });
}

export function stripePublishableKey() {
  return process.env["STRIPE_PUBLISHABLE_KEY"] ?? "";
}

export type ShippingInput = {
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  building: string;
  street: string;
  area: string;
  postcode?: string | undefined;
  country: string;
  notes?: string | undefined;
};

function addressLine(s: ShippingInput) {
  return `${s.building} ${s.street}`.trim();
}

/**
 * Creates (or reuses) a Stripe PaymentIntent for the current Shopify cart.
 * Prices always come from a *server-side* cart fetch, so they can't be tampered with.
 */
export async function startPayment(input: {
  cartId: string;
  shipping: ShippingInput;
  paymentIntentId?: string;
}) {
  const cart = await cartFetch(input.cartId);
  if (!cart || cart.lines.length === 0) throw new Error("Your cart is empty");

  const stripe = stripeClient();
  const totals = computeTotals(cart);
  const currency = (cart.currency || "EUR").toLowerCase();
  const amount = Math.round(totals.grandTotal * 100);
  const s = input.shipping;

  const metadata: Record<string, string> = {
    shopify_cart_id: cart.id,
    delivery_fee: totals.delivery.toFixed(2),
    vat_amount: totals.tax.toFixed(2),
    email: s.email,
    first_name: s.firstName,
    last_name: s.lastName,
    phone: s.phone,
    address1: addressLine(s).slice(0, 480),
    area: s.area,
    postcode: s.postcode ?? "",
    country: s.country,
    notes: (s.notes ?? "").slice(0, 480),
  };

  const shippingParam = {
    name: `${s.firstName} ${s.lastName}`.trim(),
    phone: s.phone,
    address: {
      line1: addressLine(s),
      city: s.area,
      postal_code: s.postcode ?? "",
      country: "MT",
    },
  };

  if (input.paymentIntentId) {
    const existing = await stripe.paymentIntents.retrieve(input.paymentIntentId);
    if (
      existing.status === "requires_payment_method" ||
      existing.status === "requires_confirmation"
    ) {
      const updated = await stripe.paymentIntents.update(existing.id, {
        amount,
        currency,
        metadata,
        receipt_email: s.email,
        shipping: shippingParam,
      });
      return {
        clientSecret: updated.client_secret ?? "",
        paymentIntentId: updated.id,
        amount: amount / 100,
        currency: currency.toUpperCase(),
      };
    }
  }

  const intent = await stripe.paymentIntents.create({
    amount,
    currency,
    automatic_payment_methods: { enabled: true },
    receipt_email: s.email,
    description: `ProChimps order · ${cart.totalQuantity} item(s)`,
    metadata,
    shipping: shippingParam,
  });

  return {
    clientSecret: intent.client_secret ?? "",
    paymentIntentId: intent.id,
    amount: amount / 100,
    currency: currency.toUpperCase(),
  };
}

export type FinalizedOrder = {
  paid: boolean;
  paymentStatus: "paid" | "partially_paid" | "pending";
  orderNumber: string;
  shopifyOrderId: string | null;
  shopifySynced: boolean;
  syncError: string | null;
  email: string;
  phone: string;
  customerName: string;
  total: number;
  amountPaid: number;
  currency: string;
  /** Delivery fee contained in total. */
  deliveryFee: number;
  /** VAT contained in total. */
  taxAmount: number;
  items: Array<{ title: string; quantity: number; total: number; variantId?: string }>;
};

/**
 * Verifies the payment with Stripe and (once) creates the matching Shopify order.
 * Idempotent: the created Shopify order id is written back onto the PaymentIntent.
 */
export async function finalizeOrder(paymentIntentId: string): Promise<FinalizedOrder> {
  const stripe = stripeClient();
  const pi = await stripe.paymentIntents.retrieve(paymentIntentId, {
    expand: ["latest_charge", "latest_charge.balance_transaction"],
  });
  const m = (pi.metadata ?? {}) as Record<string, string>;

  const charge =
    pi.latest_charge && typeof pi.latest_charge !== "string" ? pi.latest_charge : null;
  const pmDetails = charge?.payment_method_details ?? null;
  const card = pmDetails?.card ?? null;
  const cardBrand = card?.brand ?? undefined;
  const cardLast4 = card?.last4 ?? undefined;
  const paymentMethodType = pmDetails?.type ?? undefined;
  const walletType = card?.wallet?.type ?? undefined;
  const processedAt = charge?.created
    ? new Date(charge.created * 1000).toISOString()
    : new Date().toISOString();
  const billing = charge?.billing_details ?? null;

  const currency = (pi.currency ?? "eur").toUpperCase();
  const total = (pi.amount ?? 0) / 100;
  const amountPaid = (pi.amount_received ?? 0) / 100;
  const paid = pi.status === "succeeded" && amountPaid >= total - 0.01;
  const paymentStatus: FinalizedOrder["paymentStatus"] =
    amountPaid <= 0 ? "pending" : paid ? "paid" : "partially_paid";

  const customerName =
    `${m["first_name"] ?? ""} ${m["last_name"] ?? ""}`.trim() || (billing?.name ?? "");
  const email = m["email"] ?? pi.receipt_email ?? billing?.email ?? "";
  const phone = m["phone"] ?? billing?.phone ?? "";


  // Cart lines (source of truth for what was bought).
  const cart = m["shopify_cart_id"] ? await cartFetch(m["shopify_cart_id"]) : null;
  const items =
    cart?.lines.map((l) => ({
      title: l.title,
      quantity: l.quantity,
      total: l.lineTotal,
      variantId: l.variantId,
    })) ?? [];
  const cartTotals = cart ? computeTotals(cart) : null;
  const deliveryFee = cartTotals
    ? cartTotals.delivery
    : Number.parseFloat(m["delivery_fee"] ?? "0") || 0;
  const taxAmount = cartTotals ? cartTotals.tax : Number.parseFloat(m["vat_amount"] ?? "0") || 0;

  let shopifyOrderId = m["shopify_order_id"] ?? null;
  let orderNumber = m["shopify_order_name"] ?? "";
  let syncError: string | null = m["shopify_sync_error"] ?? null;

  if (!shopifyOrderId && amountPaid > 0 && cart && cart.lines.length > 0) {
    try {
      const created = await createShopifyOrder({
        email,
        ...(phone ? { phone } : {}),
        firstName: m["first_name"] ?? "",
        lastName: m["last_name"] ?? "",
        address1: m["address1"] ?? "",
        city: m["area"] ?? "",
        ...(m["postcode"] ? { zip: m["postcode"] } : {}),
        countryCode: "MT",
        ...(m["notes"] ? { note: m["notes"] } : {}),
        currency,
        amountPaid,
        orderTotal: total,
        deliveryFee,
        taxAmount,
        reference: pi.id,
        gateway: "stripe",
        tags: ["stripe", `paid-${paymentStatus}`, ...(walletType ? [walletType] : [])],
        ...(charge?.id ? { authorizationCode: charge.id } : {}),
        processedAt,
        ...(cardBrand ? { cardBrand } : {}),
        ...(cardLast4 ? { cardLast4 } : {}),
        ...(walletType ?? paymentMethodType
          ? { paymentMethodType: walletType ?? paymentMethodType! }
          : {}),
        lines: cart.lines.map((l) => ({
          variantId: l.variantId,
          quantity: l.quantity,
          price: l.price,
          title: l.title,
        })),

      });
      shopifyOrderId = created.id;
      orderNumber = created.name;
      syncError = null;
      await stripe.paymentIntents.update(pi.id, {
        metadata: {
          ...m,
          shopify_order_id: created.id,
          shopify_order_name: created.name,
          shopify_sync_error: "",
        },
      });
    } catch (err) {
      syncError = err instanceof Error ? err.message : "Shopify sync failed";
      await stripe.paymentIntents.update(pi.id, {
        metadata: { ...m, shopify_sync_error: syncError.slice(0, 480) },
      });
    }
  }

  if (!orderNumber) orderNumber = `PC-${pi.id.slice(-10).toUpperCase()}`;

  return {
    paid,
    paymentStatus,
    orderNumber,
    shopifyOrderId,
    shopifySynced: Boolean(shopifyOrderId),
    syncError,
    email,
    phone,
    customerName,
    total,
    amountPaid,
    currency,
    deliveryFee,
    taxAmount,
    items,
  };
}

/* ----------------------------- cash on delivery ---------------------------- */

/**
 * Places an unpaid (cash on delivery) order straight into Shopify.
 * Prices always come from a server-side cart fetch.
 */
export async function placeCodOrder(input: {
  cartId: string;
  shipping: ShippingInput;
}): Promise<FinalizedOrder> {
  const cart = await cartFetch(input.cartId);
  if (!cart || cart.lines.length === 0) throw new Error("Your cart is empty");

  const s = input.shipping;
  const currency = (cart.currency || "EUR").toUpperCase();
  const totals = computeTotals(cart);
  const total = totals.grandTotal;
  const reference = `COD-${Date.now().toString(36).toUpperCase()}`;
  const items = cart.lines.map((l) => ({
    title: l.title,
    quantity: l.quantity,
    total: l.lineTotal,
    variantId: l.variantId,
  }));

  // COD is only confirmed to the customer after Shopify accepts the order.
  // This avoids clearing the cart and displaying success for an order that the
  // warehouse never received.
  const created = await createShopifyOrder({
    email: s.email,
    ...(s.phone ? { phone: s.phone } : {}),
    firstName: s.firstName,
    lastName: s.lastName,
    address1: addressLine(s),
    city: s.area,
    ...(s.postcode ? { zip: s.postcode } : {}),
    countryCode: "MT",
    note: [s.notes, "Cash on delivery — collect payment at the door."]
      .filter(Boolean)
      .join(" · "),
    currency,
    amountPaid: 0,
    orderTotal: total,
    deliveryFee: totals.delivery,
    taxAmount: totals.tax,
    reference,
    gateway: "Cash on Delivery",
    tags: ["cash-on-delivery"],
    lines: cart.lines.map((l) => ({
      variantId: l.variantId,
      quantity: l.quantity,
      price: l.price,
      title: l.title,
    })),
  });

  return {
    paid: false,
    paymentStatus: "pending",
    orderNumber: created.name,
    shopifyOrderId: created.id,
    shopifySynced: true,
    syncError: null,
    email: s.email,
    phone: s.phone,
    customerName: `${s.firstName} ${s.lastName}`.trim(),
    total,
    amountPaid: 0,
    currency,
    deliveryFee: totals.delivery,
    taxAmount: totals.tax,
    items,
  };
}
