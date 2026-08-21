import { storefrontApiRequest } from "./shopify";

const CART_FRAGMENT = `
  fragment CartCore on Cart {
    id
    checkoutUrl
    totalQuantity
    cost {
      subtotalAmount { amount currencyCode }
      totalAmount { amount currencyCode }
      totalTaxAmount { amount currencyCode }
    }
    lines(first: 100) {
      edges {
        node {
          id
          quantity
          cost { totalAmount { amount currencyCode } }
          merchandise {
            ... on ProductVariant {
              id
              title
              availableForSale
              image { url }
              price { amount currencyCode }
              compareAtPrice { amount currencyCode }
              product { handle title }
            }
          }
        }
      }
    }
  }
`;

export type CartLine = {
  id: string;
  quantity: number;
  lineTotal: number;
  variantId: string;
  variantTitle: string;
  handle: string;
  title: string;
  image?: string;
  price: number;
  compareAt?: number;
  currency: string;
};

export type Cart = {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  subtotal: number;
  total: number;
  /** VAT included in the total, when Shopify reports it. */
  tax: number | null;
  currency: string;
  lines: CartLine[];
};

type RawCart = {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  cost: {
    subtotalAmount: { amount: string; currencyCode: string };
    totalAmount: { amount: string; currencyCode: string };
    totalTaxAmount: { amount: string; currencyCode: string } | null;
  };
  lines: {
    edges: Array<{
      node: {
        id: string;
        quantity: number;
        cost: { totalAmount: { amount: string; currencyCode: string } };
        merchandise: {
          id: string;
          title: string;
          image: { url: string } | null;
          price: { amount: string; currencyCode: string };
          compareAtPrice: { amount: string; currencyCode: string } | null;
          product: { handle: string; title: string };
        };
      };
    }>;
  };
};

function mapCart(raw: RawCart): Cart {
  return {
    id: raw.id,
    checkoutUrl: raw.checkoutUrl,
    totalQuantity: raw.totalQuantity,
    subtotal: Number.parseFloat(raw.cost.subtotalAmount.amount),
    total: Number.parseFloat(raw.cost.totalAmount.amount),
    tax: raw.cost.totalTaxAmount ? Number.parseFloat(raw.cost.totalTaxAmount.amount) : null,
    currency: raw.cost.totalAmount.currencyCode,
    lines: raw.lines.edges.map((e) => {
      const m = e.node.merchandise;
      const price = Number.parseFloat(m.price.amount);
      const compareAt = m.compareAtPrice ? Number.parseFloat(m.compareAtPrice.amount) : 0;
      return {
        id: e.node.id,
        quantity: e.node.quantity,
        lineTotal: Number.parseFloat(e.node.cost.totalAmount.amount),
        variantId: m.id,
        variantTitle: m.title,
        handle: m.product.handle,
        title: m.product.title,
        ...(m.image?.url ? { image: m.image.url } : {}),
        price,
        ...(compareAt > price ? { compareAt } : {}),
        currency: m.price.currencyCode,
      };
    }),
  };
}

export async function cartCreate(
  lines: Array<{ merchandiseId: string; quantity: number }> = [],
): Promise<Cart | null> {
  const data = await storefrontApiRequest<{ cartCreate: { cart: RawCart | null } }>(
    `${CART_FRAGMENT}
     mutation CartCreate($lines: [CartLineInput!]) {
       cartCreate(input: { lines: $lines }) {
         cart { ...CartCore }
         userErrors { field message }
       }
     }`,
    { lines },
  );
  return data?.cartCreate.cart ? mapCart(data.cartCreate.cart) : null;
}

export async function cartFetch(cartId: string): Promise<Cart | null> {
  const data = await storefrontApiRequest<{ cart: RawCart | null }>(
    `${CART_FRAGMENT}
     query CartFetch($cartId: ID!) { cart(id: $cartId) { ...CartCore } }`,
    { cartId },
  );
  return data?.cart ? mapCart(data.cart) : null;
}

export async function cartLinesAdd(
  cartId: string,
  lines: Array<{ merchandiseId: string; quantity: number }>,
): Promise<Cart | null> {
  const data = await storefrontApiRequest<{ cartLinesAdd: { cart: RawCart | null } }>(
    `${CART_FRAGMENT}
     mutation CartLinesAdd($cartId: ID!, $lines: [CartLineInput!]!) {
       cartLinesAdd(cartId: $cartId, lines: $lines) {
         cart { ...CartCore }
         userErrors { field message }
       }
     }`,
    { cartId, lines },
  );
  return data?.cartLinesAdd.cart ? mapCart(data.cartLinesAdd.cart) : null;
}

export async function cartLinesUpdate(
  cartId: string,
  lines: Array<{ id: string; quantity: number }>,
): Promise<Cart | null> {
  const data = await storefrontApiRequest<{ cartLinesUpdate: { cart: RawCart | null } }>(
    `${CART_FRAGMENT}
     mutation CartLinesUpdate($cartId: ID!, $lines: [CartLineUpdateInput!]!) {
       cartLinesUpdate(cartId: $cartId, lines: $lines) {
         cart { ...CartCore }
         userErrors { field message }
       }
     }`,
    { cartId, lines },
  );
  return data?.cartLinesUpdate.cart ? mapCart(data.cartLinesUpdate.cart) : null;
}

export async function cartLinesRemove(
  cartId: string,
  lineIds: string[],
): Promise<Cart | null> {
  const data = await storefrontApiRequest<{ cartLinesRemove: { cart: RawCart | null } }>(
    `${CART_FRAGMENT}
     mutation CartLinesRemove($cartId: ID!, $lineIds: [ID!]!) {
       cartLinesRemove(cartId: $cartId, lineIds: $lineIds) {
         cart { ...CartCore }
         userErrors { field message }
       }
     }`,
    { cartId, lineIds },
  );
  return data?.cartLinesRemove.cart ? mapCart(data.cartLinesRemove.cart) : null;
}
