import { supabase } from "@/integrations/supabase/client";

/** Stable per-browser id so wishlists can sync without any login. */
const DEVICE_KEY = "prochimps_device_id";

export function getDeviceId(): string {
  if (typeof window === "undefined") return "server";
  let id = window.localStorage.getItem(DEVICE_KEY);
  if (!id) {
    id = crypto.randomUUID();
    window.localStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

/* ---------------------------------- orders --------------------------------- */

export type SavedOrder = {
  id: string;
  order_number: string;
  email: string;
  status: string;
  tracking_number: string | null;
  tracking_url: string | null;
  carrier: string | null;
  total_amount: number | null;
  currency: string | null;
  items: unknown;
  created_at: string;
};

export async function saveOrder(order: {
  order_number: string;
  email: string;
  customer_name?: string;
  phone?: string;
  shopify_order_id?: string | undefined;
  shopify_sync_error?: string | null;
  stripe_payment_intent?: string | null;
  payment_status?: string;
  amount_paid?: number;
  total_amount?: number;
  currency?: string;
  session_id?: string;
  address?: Record<string, unknown>;
  items?: unknown[];
}) {
  const { data, error } = await supabase
    .from("orders")
    .upsert(order, { onConflict: "order_number" })
    .select()
    .single();
  if (error) throw error;
  return data as SavedOrder;
}

/** Order tracking lookup — requires both the order number and the email. */
export async function lookupOrder(orderNumber: string, email: string) {
  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .eq("order_number", orderNumber.trim())
    .ilike("email", email.trim())
    .maybeSingle();
  if (error) throw error;
  return (data as SavedOrder | null) ?? null;
}

/* --------------------------------- wishlist -------------------------------- */

export type WishlistRow = {
  id: string;
  product_handle: string;
  product_id: string | null;
  title: string | null;
  image_url: string | null;
  price: number | null;
  currency: string | null;
};

export async function fetchWishlist() {
  const { data, error } = await supabase
    .from("wishlists")
    .select("id, product_handle, product_id, title, image_url, price, currency")
    .eq("device_id", getDeviceId())
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as WishlistRow[];
}

export async function addToWishlist(item: {
  product_handle: string;
  product_id?: string;
  title?: string;
  image_url?: string;
  price?: number;
  currency?: string;
}) {
  const { error } = await supabase
    .from("wishlists")
    .upsert({ ...item, device_id: getDeviceId() }, { onConflict: "device_id,product_handle" });
  if (error) throw error;
}

export async function removeFromWishlist(productHandle: string) {
  const { error } = await supabase
    .from("wishlists")
    .delete()
    .eq("device_id", getDeviceId())
    .eq("product_handle", productHandle);
  if (error) throw error;
}

/* ---------------------------------- leads ---------------------------------- */

export async function subscribeToNewsletter(email: string, source = "footer") {
  const { error } = await supabase
    .from("newsletter_subscribers")
    .insert({ email: email.trim().toLowerCase(), source });
  // 23505 = already subscribed, treat as success
  if (error && error.code !== "23505") throw error;
}

export async function submitContactMessage(payload: {
  name?: string;
  email: string;
  phone?: string;
  subject?: string;
  message: string;
  order_number?: string;
}) {
  const { error } = await supabase.from("contact_messages").insert(payload);
  if (error) throw error;
}

/* ------------------------------ content extras ----------------------------- */

export type ProductReview = {
  id: string;
  author_name: string;
  rating: number;
  title: string | null;
  body: string | null;
  created_at: string;
};

export async function fetchProductReviews(productHandle: string) {
  const { data, error } = await supabase
    .from("product_reviews")
    .select("id, author_name, rating, title, body, created_at")
    .eq("product_handle", productHandle)
    .eq("is_approved", true)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as ProductReview[];
}

export async function submitProductReview(review: {
  product_handle: string;
  author_name: string;
  rating: number;
  title?: string;
  body?: string;
}) {
  const { error } = await supabase.from("product_reviews").insert(review);
  if (error) throw error;
}

export type ProductFaq = { id: string; question: string; answer: string };

export async function fetchProductFaqs(productHandle: string) {
  const { data, error } = await supabase
    .from("product_faqs")
    .select("id, question, answer")
    .eq("product_handle", productHandle)
    .eq("is_published", true)
    .order("sort_order", { ascending: true });
  if (error) throw error;
  return (data ?? []) as ProductFaq[];
}

export type SiteBanner = {
  id: string;
  slot: string;
  title: string | null;
  subtitle: string | null;
  image_url: string | null;
  link_url: string | null;
};

export async function fetchBanners(slot: string) {
  const { data, error } = await supabase
    .from("site_banners")
    .select("id, slot, title, subtitle, image_url, link_url")
    .eq("slot", slot)
    .eq("is_published", true)
    .order("sort_order", { ascending: true });
  if (error) throw error;
  return (data ?? []) as SiteBanner[];
}

/* ------------------------------ cart snapshots ----------------------------- */

/** Mirrors the live Shopify cart into Supabase so add-to-cart is saved per device. */
export async function saveCartSnapshot(snapshot: {
  cart_id: string | null;
  checkout_url?: string | null;
  total_quantity: number;
  subtotal?: number | null;
  currency?: string | null;
  items: unknown[];
}) {
  const { error } = await supabase.from("cart_snapshots").upsert(
    {
      device_id: getDeviceId(),
      ...snapshot,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "device_id" },
  );
  if (error) console.error("cart snapshot failed", error.message);
}

/* --------------------------- abandoned checkouts --------------------------- */

/** Upserts the in-progress checkout so the admin can follow up on drop-offs. */
export async function trackAbandonedCheckout(input: {
  session_id: string;
  cart_id: string | null;
  email?: string | null;
  phone?: string | null;
  customer_name?: string | null;
  address?: unknown;
  items: unknown[];
  total_amount?: number | null;
  currency?: string | null;
  stage?: string;
  shopify_checkout_url?: string | null;
}) {
  const { error } = await supabase.from("abandoned_checkouts").upsert(
    {
      device_id: getDeviceId(),
      recovered: false,
      ...input,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "session_id" },
  );
  if (error) console.error("abandoned checkout track failed", error.message);
}

/** Marks the session's checkout as converted once the order is placed. */
export async function markCheckoutRecovered(sessionId: string) {
  const { error } = await supabase
    .from("abandoned_checkouts")
    .update({ recovered: true, updated_at: new Date().toISOString() })
    .eq("session_id", sessionId);
  if (error) console.error("abandoned checkout recover failed", error.message);
}
