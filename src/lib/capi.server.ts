/**
 * Meta Conversions API (server side).
 *
 * Sends the same commerce events as the browser pixel, with a shared
 * `event_id` so Meta de-duplicates browser + server hits. All personal
 * identifiers are SHA-256 hashed before they leave the server, as Meta requires.
 */
import { META_PIXEL_ID } from "./pixel-id";

const GRAPH_VERSION = "v21.0";

async function sha256(value: string) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

const norm = (v: string) => v.trim().toLowerCase();

async function hashed(value: string | undefined, transform: (v: string) => string = norm) {
  if (!value) return undefined;
  const cleaned = transform(value);
  if (!cleaned) return undefined;
  return sha256(cleaned);
}

export type MetaUserData = {
  email?: string | undefined;
  phone?: string | undefined;
  firstName?: string | undefined;
  lastName?: string | undefined;
  city?: string | undefined;
  zip?: string | undefined;
  country?: string | undefined;
  /** _fbp cookie value from the browser. */
  fbp?: string | undefined;
  /** _fbc cookie value (derived from fbclid) from the browser. */
  fbc?: string | undefined;
  clientIp?: string | undefined;
  userAgent?: string | undefined;
  /** Stable per-device id, improves match quality. */
  externalId?: string | undefined;
};

export type MetaEventInput = {
  eventName:
    | "Purchase"
    | "InitiateCheckout"
    | "AddPaymentInfo"
    | "AddToCart"
    | "ViewContent"
    | "Lead";
  /** Must match the browser pixel eventID for de-duplication. */
  eventId: string;
  eventSourceUrl?: string | undefined;
  eventTime?: number | undefined;
  value?: number | undefined;
  currency?: string | undefined;
  orderId?: string | undefined;
  contents?: Array<{ id: string; quantity: number; item_price?: number | undefined }> | undefined;
  numItems?: number | undefined;
  user: MetaUserData;
};

export async function sendMetaConversion(input: MetaEventInput) {
  const token = process.env["META_CAPI_ACCESS_TOKEN"];
  if (!token) return { sent: false, reason: "META_CAPI_ACCESS_TOKEN is not configured" };

  const u = input.user;
  const digits = (v: string) => v.replace(/[^\d]/g, "");

  const user_data: Record<string, unknown> = {
    ...(await hashed(u.email).then((v) => (v ? { em: [v] } : {}))),
    ...(await hashed(u.phone, digits).then((v) => (v ? { ph: [v] } : {}))),
    ...(await hashed(u.firstName).then((v) => (v ? { fn: [v] } : {}))),
    ...(await hashed(u.lastName).then((v) => (v ? { ln: [v] } : {}))),
    ...(await hashed(u.city, (v) => norm(v).replace(/\s+/g, "")).then((v) =>
      v ? { ct: [v] } : {},
    )),
    ...(await hashed(u.zip, (v) => norm(v).replace(/\s+/g, "")).then((v) => (v ? { zp: [v] } : {}))),
    ...(await hashed(u.country, (v) => norm(v).slice(0, 2)).then((v) => (v ? { country: [v] } : {}))),
    ...(u.fbp ? { fbp: u.fbp } : {}),
    ...(u.fbc ? { fbc: u.fbc } : {}),
    ...(u.clientIp ? { client_ip_address: u.clientIp } : {}),
    ...(u.userAgent ? { client_user_agent: u.userAgent } : {}),
    ...(u.externalId ? { external_id: [await sha256(u.externalId)] } : {}),
  };

  const custom_data: Record<string, unknown> = {
    ...(input.currency ? { currency: input.currency.toUpperCase() } : {}),
    ...(input.value !== undefined ? { value: Number(input.value.toFixed(2)) } : {}),
    ...(input.contents?.length
      ? {
          contents: input.contents,
          content_ids: input.contents.map((c) => c.id),
          content_type: "product",
        }
      : {}),
    ...(input.numItems !== undefined ? { num_items: input.numItems } : {}),
    ...(input.orderId ? { order_id: input.orderId } : {}),
  };

  const payload = {
    data: [
      {
        event_name: input.eventName,
        event_time: input.eventTime ?? Math.floor(Date.now() / 1000),
        event_id: input.eventId,
        action_source: "website",
        ...(input.eventSourceUrl ? { event_source_url: input.eventSourceUrl } : {}),
        user_data,
        custom_data,
      },
    ],
    ...(process.env["META_CAPI_TEST_EVENT_CODE"]
      ? { test_event_code: process.env["META_CAPI_TEST_EVENT_CODE"] }
      : {}),
  };

  const res = await fetch(
    `https://graph.facebook.com/${GRAPH_VERSION}/${META_PIXEL_ID}/events?access_token=${encodeURIComponent(token)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
  );

  const body = (await res.json().catch(() => ({}))) as {
    events_received?: number;
    error?: { message?: string };
  };
  if (!res.ok) {
    return { sent: false, reason: body.error?.message ?? `Meta CAPI error ${res.status}` };
  }
  return { sent: true, eventsReceived: body.events_received ?? 0 };
}
