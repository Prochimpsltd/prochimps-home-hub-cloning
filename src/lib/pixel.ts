/**
 * Meta (Facebook) Pixel — client-side tracking.
 * Fires standard e-commerce events so Ads Manager can optimise on real signals.
 * Key events are mirrored server-side through the Conversions API using the
 * same eventID, so Meta de-duplicates browser + server hits.
 */
import { META_PIXEL_ID } from "./pixel-id";

export { META_PIXEL_ID };

type FbqArgs = unknown[];

declare global {
  interface Window {
    fbq?: ((...args: FbqArgs) => void) & { callMethod?: (...args: FbqArgs) => void; queue?: FbqArgs[]; loaded?: boolean; version?: string; push?: unknown };
    _fbq?: unknown;
  }
}

let initialized = false;

/** Advanced-matching data set on init (Meta hashes it in the browser). */
type AdvancedMatch = {
  em?: string;
  ph?: string;
  fn?: string;
  ln?: string;
  ct?: string;
  zp?: string;
  country?: string;
  external_id?: string;
};

let advancedMatch: AdvancedMatch = {};

const MATCH_KEY = "pc_fb_match";

function loadMatch(): AdvancedMatch {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(MATCH_KEY);
    return raw ? (JSON.parse(raw) as AdvancedMatch) : {};
  } catch {
    return {};
  }
}

export function initMetaPixel() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;
  advancedMatch = { ...loadMatch(), ...advancedMatch };

  if (!window.fbq) {
    const n: Window["fbq"] = function (...args: FbqArgs) {
      if (n!.callMethod) n!.callMethod(...args);
      else n!.queue!.push(args);
    } as NonNullable<Window["fbq"]>;
    n!.queue = [];
    n!.loaded = true;
    n!.version = "2.0";
    n!.push = n;
    window.fbq = n;
    window._fbq = n;

    const script = document.createElement("script");
    script.async = true;
    script.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(script);
  }

  window.fbq!("init", META_PIXEL_ID, advancedMatch);
}

/**
 * Feeds known customer details into the pixel (advanced matching) and keeps
 * them on the device so later events keep the same match quality.
 */
export function setPixelUserData(data: {
  email?: string;
  phone?: string;
  firstName?: string;
  lastName?: string;
  city?: string;
  zip?: string;
  country?: string;
  externalId?: string;
}) {
  if (typeof window === "undefined") return;
  const next: AdvancedMatch = {
    ...advancedMatch,
    ...(data.email ? { em: data.email.trim().toLowerCase() } : {}),
    ...(data.phone ? { ph: data.phone.replace(/[^\d]/g, "") } : {}),
    ...(data.firstName ? { fn: data.firstName.trim().toLowerCase() } : {}),
    ...(data.lastName ? { ln: data.lastName.trim().toLowerCase() } : {}),
    ...(data.city ? { ct: data.city.trim().toLowerCase().replace(/\s+/g, "") } : {}),
    ...(data.zip ? { zp: data.zip.trim().toLowerCase().replace(/\s+/g, "") } : {}),
    ...(data.country ? { country: data.country.trim().toLowerCase().slice(0, 2) } : {}),
    ...(data.externalId ? { external_id: data.externalId } : {}),
  };
  advancedMatch = next;
  try {
    window.localStorage.setItem(MATCH_KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable */
  }
  if (initialized && window.fbq) window.fbq!("init", META_PIXEL_ID, next);
}

/** Reads a browser cookie (used for _fbp / _fbc). */
function cookie(name: string) {
  if (typeof document === "undefined") return undefined;
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match?.[1] ? decodeURIComponent(match[1]) : undefined;
}

export function metaMatchPayload() {
  const m = { ...advancedMatch, ...loadMatch() };
  return {
    ...(m.em ? { email: m.em } : {}),
    ...(m.ph ? { phone: m.ph } : {}),
    ...(m.fn ? { firstName: m.fn } : {}),
    ...(m.ln ? { lastName: m.ln } : {}),
    ...(m.ct ? { city: m.ct } : {}),
    ...(m.zp ? { zip: m.zp } : {}),
    ...(m.country ? { country: m.country } : {}),
    ...(m.external_id ? { externalId: m.external_id } : {}),
    ...(cookie("_fbp") ? { fbp: cookie("_fbp")! } : {}),
    ...(cookie("_fbc") ? { fbc: cookie("_fbc")! } : {}),
  };
}

/** Unique event id so a future Conversions API call can be de-duplicated. */
function eventId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function track(event: string, params?: Record<string, unknown>, id?: string) {
  if (typeof window === "undefined") return;
  initMetaPixel();
  window.fbq!("track", event, params ?? {}, { eventID: id ?? eventId(event) });
}

/** Mirrors an event to the Conversions API with the same eventID. */
async function mirror(
  eventName: "Purchase" | "InitiateCheckout" | "AddPaymentInfo" | "AddToCart" | "ViewContent",
  eventId: string,
  payload: {
    value?: number;
    currency?: string;
    orderId?: string;
    numItems?: number;
    contents?: Array<{ id: string; quantity: number; item_price?: number }>;
  },
) {
  if (typeof window === "undefined") return;
  try {
    const { sendMetaConversionEvent } = await import("./capi.functions");
    await sendMetaConversionEvent({
      data: {
        eventName,
        eventId,
        eventSourceUrl: window.location.href,
        ...payload,
        user: metaMatchPayload(),
      },
    });
  } catch {
    /* never block the UI on tracking */
  }
}

export function pixelPageView() {
  track("PageView");
}


type PixelItem = {
  id: string;
  name?: string;
  price?: number;
  quantity?: number;
  category?: string;
};

function contents(items: PixelItem[]) {
  return items.map((it) => ({
    id: it.id,
    quantity: it.quantity ?? 1,
    item_price: it.price,
  }));
}

export function pixelViewContent(p: {
  id: string;
  name: string;
  price: number;
  currency: string;
  category?: string;
}) {
  const id = eventId("ViewContent");
  track(
    "ViewContent",
    {
      content_type: "product",
      content_ids: [p.id],
      content_name: p.name,
      content_category: p.category,
      contents: contents([{ ...p, quantity: 1 }]),
      value: p.price,
      currency: p.currency,
    },
    id,
  );
  void mirror("ViewContent", id, {
    value: p.price,
    currency: p.currency,
    contents: contents([{ ...p, quantity: 1 }]).map((c) => ({
      id: c.id,
      quantity: c.quantity,
      ...(c.item_price !== undefined ? { item_price: c.item_price } : {}),
    })),
  });
}

export function pixelAddToCart(p: {
  id: string;
  name: string;
  price: number;
  currency: string;
  quantity: number;
  category?: string;
}) {
  const id = eventId("AddToCart");
  track(
    "AddToCart",
    {
      content_type: "product",
      content_ids: [p.id],
      content_name: p.name,
      content_category: p.category,
      contents: contents([p]),
      value: p.price * p.quantity,
      currency: p.currency,
    },
    id,
  );
  void mirror("AddToCart", id, {
    value: p.price * p.quantity,
    currency: p.currency,
    numItems: p.quantity,
    contents: [{ id: p.id, quantity: p.quantity, item_price: p.price }],
  });
}

function cartContents(items: PixelItem[]) {
  return items.map((i) => ({
    id: i.id,
    quantity: i.quantity ?? 1,
    ...(i.price !== undefined ? { item_price: i.price } : {}),
  }));
}

export function pixelInitiateCheckout(cart: {
  value: number;
  currency: string;
  items: PixelItem[];
}) {
  const id = eventId("InitiateCheckout");
  const numItems = cart.items.reduce((n, i) => n + (i.quantity ?? 1), 0);
  track(
    "InitiateCheckout",
    {
      content_type: "product",
      content_ids: cart.items.map((i) => i.id),
      contents: contents(cart.items),
      num_items: numItems,
      value: cart.value,
      currency: cart.currency,
    },
    id,
  );
  void mirror("InitiateCheckout", id, {
    value: cart.value,
    currency: cart.currency,
    numItems,
    contents: cartContents(cart.items),
  });
}

export function pixelAddPaymentInfo(cart: {
  value: number;
  currency: string;
  items: PixelItem[];
}) {
  const id = eventId("AddPaymentInfo");
  track(
    "AddPaymentInfo",
    {
      content_type: "product",
      content_ids: cart.items.map((i) => i.id),
      contents: contents(cart.items),
      value: cart.value,
      currency: cart.currency,
    },
    id,
  );
  void mirror("AddPaymentInfo", id, {
    value: cart.value,
    currency: cart.currency,
    contents: cartContents(cart.items),
  });
}

export function pixelPurchase(order: {
  orderNumber: string;
  value: number;
  currency: string;
  items: PixelItem[];
}) {
  // stable id per order → no double counting on refresh of the thank-you page
  // and perfect browser ↔ Conversions API de-duplication.
  const id = `purchase-${order.orderNumber}`;
  const numItems = order.items.reduce((n, i) => n + (i.quantity ?? 1), 0);
  track(
    "Purchase",
    {
      content_type: "product",
      content_ids: order.items.map((i) => i.id),
      contents: contents(order.items),
      num_items: numItems,
      value: order.value,
      currency: order.currency,
      order_id: order.orderNumber,
    },
    id,
  );
  void mirror("Purchase", id, {
    value: order.value,
    currency: order.currency,
    orderId: order.orderNumber,
    numItems,
    contents: cartContents(order.items),
  });
}


export function pixelSearch(term: string, params?: { products?: number }) {
  track("Search", {
    search_string: term,
    content_type: "product",
    ...(params?.products !== undefined ? { num_items: params.products } : {}),
  });
}

export function pixelLead(params?: Record<string, unknown>) {
  track("Lead", params);
}
