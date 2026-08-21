/**
 * Shopify Admin API (server only) — used to push paid ProChimps orders into
 * Shopify so stock, fulfilment and financial status stay in sync.
 */
import { SHOPIFY_API_VERSION, SHOPIFY_STORE_PERMANENT_DOMAIN } from "./shopify";

const ADMIN_URL = `https://${SHOPIFY_STORE_PERMANENT_DOMAIN}/admin/api/${SHOPIFY_API_VERSION}/graphql.json`;

async function adminRequest<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  // Prefer the store's own permanent Admin API access token (custom app),
  // falling back to the connector-managed token if present.
  const token =
    process.env["SHOPIFY_ADMIN_ACCESS_TOKEN"] || process.env["SHOPIFY_ACCESS_TOKEN"];
  if (!token) throw new Error("Shopify Admin API token is not configured");


  const res = await fetch(ADMIN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": token,
    },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Shopify Admin API error ${res.status}: ${body.slice(0, 500)}`);
  }
  const json = (await res.json()) as { data?: T; errors?: Array<{ message: string }> };
  if (json.errors?.length) throw new Error(json.errors.map((e) => e.message).join(", "));
  if (!json.data) throw new Error("Shopify Admin API returned no data");
  return json.data;
}

const ORDER_CREATE = `
  mutation ProChimpsOrderCreate($order: OrderCreateOrderInput!, $options: OrderCreateOptionsInput) {
    orderCreate(order: $order, options: $options) {
      order {
        id
        name
        displayFinancialStatus
      }
      userErrors { field message }
    }
  }
`;

export type ShopifyOrderInput = {
  email: string;
  phone?: string;
  firstName: string;
  lastName: string;
  address1: string;
  address2?: string;
  city: string;
  zip?: string;
  countryCode: string;
  note?: string;
  currency: string;
  /** Amount actually captured through Stripe. */
  amountPaid: number;
  /** Total value of the order (goods + delivery). */
  orderTotal: number;
  /** Delivery fee included in orderTotal (VAT inclusive). */
  deliveryFee?: number;
  /** VAT included in orderTotal. */
  taxAmount?: number;
  reference: string;
  /** Extra tags, e.g. cash on delivery. */
  tags?: string[];
  /** Payment gateway label shown in Shopify. */
  gateway?: string;
  /** Stripe charge / authorization id, shown on the Shopify transaction. */
  authorizationCode?: string;
  /** ISO timestamp of the payment (defaults to now). */
  processedAt?: string;
  /** Card brand as reported by Stripe (visa, mastercard…). */
  cardBrand?: string;
  /** Last 4 digits of the card used. */
  cardLast4?: string;
  /** Stripe payment method type (card, link, apple_pay…). */
  paymentMethodType?: string;
  lines: Array<{
    variantId: string;
    quantity: number;
    price: number;
    title: string;
  }>;
};


function financialStatus(input: ShopifyOrderInput) {
  if (input.amountPaid <= 0) return "PENDING" as const;
  if (input.amountPaid + 0.01 < input.orderTotal) return "PARTIALLY_PAID" as const;
  return "PAID" as const;
}

export async function createShopifyOrder(input: ShopifyOrderInput) {
  const money = (amount: number) => ({
    shopMoney: { amount: amount.toFixed(2), currencyCode: input.currency },
  });

  const address = {
    firstName: input.firstName,
    lastName: input.lastName,
    address1: input.address1,
    ...(input.address2 ? { address2: input.address2 } : {}),
    city: input.city,
    ...(input.zip ? { zip: input.zip } : {}),
    countryCode: input.countryCode,
    ...(input.phone ? { phone: input.phone } : {}),
  };

  const processedAt = input.processedAt ?? new Date().toISOString();

  const transactions =
    input.amountPaid > 0
      ? [
          {
            kind: "SALE" as const,
            status: "SUCCESS" as const,
            gateway: input.gateway ?? "stripe",
            amountSet: money(input.amountPaid),
            processedAt,
            ...(input.authorizationCode ? { authorizationCode: input.authorizationCode } : {}),
            // JSON scalar → send an object, not a string.
            receiptJson: {
              payment_intent: input.reference,
              ...(input.authorizationCode ? { charge_id: input.authorizationCode } : {}),
              ...(input.paymentMethodType ? { payment_method: input.paymentMethodType } : {}),
              ...(input.cardBrand ? { credit_card_company: input.cardBrand } : {}),
              ...(input.cardLast4 ? { credit_card_number: `•••• •••• •••• ${input.cardLast4}` } : {}),
              amount: input.amountPaid.toFixed(2),
              currency: input.currency,
            },

          },
        ]
      : [];


  const vatRate = 0.18;
  const taxOf = (grossAmount: number) =>
    Math.round(((grossAmount * vatRate) / (1 + vatRate)) * 100) / 100;
  const shippingLines =
    input.deliveryFee && input.deliveryFee > 0
      ? [
          {
            title: "Standard delivery (Malta & Gozo)",
            priceSet: money(input.deliveryFee),
            taxLines: [
              {
                title: "VAT",
                rate: vatRate,
                priceSet: money(taxOf(input.deliveryFee)),
              },
            ],
          },
        ]
      : [{ title: "FREE delivery (Malta & Gozo)", priceSet: money(0) }];

  const order = {
    email: input.email,
    // Order-level phone is also uniqueness-checked against customers; the number
    // is kept on the shipping/billing address instead.
    currency: input.currency,
    financialStatus: financialStatus(input),
    ...(input.note ? { note: input.note } : {}),
    tags: ["prochimps-web", ...(input.tags ?? [input.gateway ?? "stripe"])],
    shippingAddress: address,
    billingAddress: address,
    // No phone here: Shopify rejects the upsert when another customer already
    // holds that number. The phone still travels on the shipping address.
    customer: {
      toUpsert: {
        email: input.email,
        firstName: input.firstName,
        lastName: input.lastName,
      },
    },
    taxesIncluded: true,
    shippingLines,
    lineItems: input.lines.map((l) => ({
      variantId: l.variantId,
      quantity: l.quantity,
      priceSet: money(l.price),
      title: l.title,
      taxLines: [
        {
          title: "VAT",
          rate: vatRate,
          priceSet: money(taxOf(l.price * l.quantity)),
        },
      ],
    })),
    ...(transactions.length ? { transactions } : {}),
    sourceIdentifier: input.reference,
    sourceName: "prochimps-web",
    processedAt,
    customAttributes: [
      { key: "payment_reference", value: input.reference },
      { key: "payment_status", value: financialStatus(input).toLowerCase() },
      { key: "amount_paid", value: input.amountPaid.toFixed(2) },
      { key: "payment_gateway", value: input.gateway ?? "stripe" },
      ...(input.paymentMethodType
        ? [{ key: "payment_method", value: input.paymentMethodType }]
        : []),
      ...(input.cardBrand && input.cardLast4
        ? [{ key: "card", value: `${input.cardBrand} •••• ${input.cardLast4}` }]
        : []),
      ...(input.phone ? [{ key: "contact_phone", value: input.phone }] : []),
    ],
  };


  const data = await adminRequest<{
    orderCreate: {
      order: { id: string; name: string; displayFinancialStatus: string | null } | null;
      userErrors: Array<{ field: string[] | null; message: string }>;
    };
  }>(ORDER_CREATE, {
    order,
    options: { inventoryBehaviour: "DECREMENT_OBEYING_POLICY", sendReceipt: true },
  });

  const { order: created, userErrors } = data.orderCreate;
  if (!created) {
    throw new Error(
      userErrors.map((e) => `${e.field?.join(".") ?? "order"}: ${e.message}`).join("; ") ||
        "Shopify rejected the order",
    );
  }
  return {
    id: created.id,
    name: created.name,
    financialStatus: created.displayFinancialStatus ?? null,
  };
}
