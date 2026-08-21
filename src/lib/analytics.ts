import {
  initMetaPixel,
  pixelAddToCart,
  pixelInitiateCheckout,
  pixelPageView,
  pixelPurchase,
  pixelSearch,
  pixelViewContent,
} from "./pixel";

type GtagParams = Record<string, unknown> | string | number | boolean | undefined;

/* eslint-disable @typescript-eslint/no-empty-object-type */
declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (
      command: "js" | "config" | "event" | "consent" | "set",
      target?: string | Date | GtagParams,
      params?: GtagParams,
    ) => void;
  }
}

const MEASUREMENT_ID = (import.meta.env as Record<string, string | undefined>)[
  "VITE_LOVABLE_CONNECTOR_GOOGLE_ANALYTICS_API_KEY"
];

let initialized = false;

export function initGoogleAnalytics() {
  if (typeof window === "undefined") return;
  initMetaPixel();
  if (initialized) return;
  if (!MEASUREMENT_ID) {
    if (import.meta.env.DEV) {
      console.warn("[GA] VITE_LOVABLE_CONNECTOR_GOOGLE_ANALYTICS_API_KEY is not configured");
    }
    return;
  }
  if (window.gtag) return;

  window.dataLayer = window.dataLayer || [];
  function gtag(...args: unknown[]) {
    window.dataLayer!.push(args);
  }
  window.gtag = gtag as NonNullable<Window["gtag"]>;

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`;
  document.head.appendChild(script);

  gtag("js", new Date());
  gtag("config", MEASUREMENT_ID, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    cookie_flags: "SameSite=None;Secure",
  });

  initialized = true;
}

export function trackPageView(path: string) {
  if (typeof window === "undefined") return;
  pixelPageView();
  if (!window.gtag || !MEASUREMENT_ID) return;
  window.gtag("event", "page_view", {
    page_path: path,
    send_to: MEASUREMENT_ID,
  });
}

export function trackViewItem(product: {
  id: string;
  name: string;
  category?: string;
  price: number;
  currency: string;
  brand?: string;
  variant?: string;
}) {
  if (typeof window === "undefined") return;
  pixelViewContent(product);
  if (!window.gtag) return;
  window.gtag("event", "view_item", {
    currency: product.currency,
    value: product.price,
    items: [
      {
        item_id: product.id,
        item_name: product.name,
        item_category: product.category,
        item_brand: product.brand,
        item_variant: product.variant,
        price: product.price,
        quantity: 1,
      },
    ],
  });
}

export function trackAddToCart(product: {
  id: string;
  name: string;
  price: number;
  currency: string;
  quantity: number;
  category?: string;
  brand?: string;
  variant?: string;
}) {
  if (typeof window === "undefined") return;
  pixelAddToCart(product);
  if (!window.gtag) return;
  window.gtag("event", "add_to_cart", {
    currency: product.currency,
    value: product.price * product.quantity,
    items: [
      {
        item_id: product.id,
        item_name: product.name,
        item_category: product.category,
        item_brand: product.brand,
        item_variant: product.variant,
        price: product.price,
        quantity: product.quantity,
      },
    ],
  });
}

export function trackBeginCheckout(cart: {
  value: number;
  currency: string;
  items: Array<{
    id: string;
    name: string;
    price: number;
    quantity: number;
    category?: string;
    brand?: string;
    variant?: string;
  }>;
}) {
  if (typeof window === "undefined") return;
  pixelInitiateCheckout(cart);
  if (!window.gtag) return;
  window.gtag("event", "begin_checkout", {
    currency: cart.currency,
    value: cart.value,
    items: cart.items.map((it) => ({
      item_id: it.id,
      item_name: it.name,
      item_category: it.category,
      item_brand: it.brand,
      item_variant: it.variant,
      price: it.price,
      quantity: it.quantity,
    })),
  });
}

export function trackPurchase(order: {
  orderNumber: string;
  value: number;
  currency: string;
  tax?: number;
  delivery?: number;
  items: Array<{
    id: string;
    name: string;
    price: number;
    quantity: number;
    category?: string;
    brand?: string;
    variant?: string;
  }>;
}) {
  if (typeof window === "undefined") return;
  pixelPurchase(order);
  if (!window.gtag) return;
  window.gtag("event", "purchase", {
    transaction_id: order.orderNumber,
    value: order.value,
    currency: order.currency,
    tax: order.tax ?? 0,
    shipping: order.delivery ?? 0,
    items: order.items.map((it) => ({
      item_id: it.id,
      item_name: it.name,
      item_category: it.category,
      item_brand: it.brand,
      item_variant: it.variant,
      price: it.price,
      quantity: it.quantity,
    })),
  });
}

export function trackSearch(
  term: string,
  extra?: { products?: number; collections?: number; pages?: number },
) {
  if (typeof window === "undefined") return;
  pixelSearch(term, extra?.products !== undefined ? { products: extra.products } : undefined);
  if (!window.gtag) return;
  window.gtag("event", "search", {
    search_term: term,
    ...(extra?.products !== undefined ? { products: extra.products } : {}),
    ...(extra?.collections !== undefined ? { collections: extra.collections } : {}),
    ...(extra?.pages !== undefined ? { pages: extra.pages } : {}),
  });
}
