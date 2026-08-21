/**
 * Single source of truth for money on the storefront and on the server.
 * Malta prices in Shopify are VAT inclusive, so tax is shown as "included".
 */

export const VAT_RATE = 0.18;
export const FREE_DELIVERY_FROM = 30;
export const DELIVERY_FEE = 7;

export type Totals = {
  /** Goods total (VAT inclusive), from Shopify. */
  goods: number;
  /** Delivery fee (VAT inclusive). */
  delivery: number;
  /** Amount the customer pays. */
  grandTotal: number;
  /** VAT contained in grandTotal. */
  tax: number;
  /** Net amount excluding VAT. */
  net: number;
  freeDelivery: boolean;
  currency: string;
};

const round = (n: number) => Math.round(n * 100) / 100;

export function computeTotals(input: {
  subtotal?: number | null;
  total?: number | null;
  tax?: number | null;
  currency?: string | null;
}): Totals {
  const goods = round(input.total ?? input.subtotal ?? 0);
  const freeDelivery = goods <= 0 || goods >= FREE_DELIVERY_FROM;
  const delivery = freeDelivery ? 0 : DELIVERY_FEE;
  const grandTotal = round(goods + delivery);
  // Prefer Shopify's own tax figure for the goods when it is available.
  const goodsTax =
    input.tax && input.tax > 0 ? round(input.tax) : round((goods * VAT_RATE) / (1 + VAT_RATE));
  const deliveryTax = round((delivery * VAT_RATE) / (1 + VAT_RATE));
  const tax = round(goodsTax + deliveryTax);
  return {
    goods,
    delivery,
    grandTotal,
    tax,
    net: round(grandTotal - tax),
    freeDelivery,
    currency: input.currency || "EUR",
  };
}
