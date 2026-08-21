import { create } from "zustand";
import {
  cartCreate,
  cartFetch,
  cartLinesAdd,
  cartLinesRemove,
  cartLinesUpdate,
  type Cart,
} from "@/lib/shopify-cart";
import { saveCartSnapshot } from "@/lib/supabase-data";

const CART_ID_KEY = "prochimps.shopify.cartId";

function readCartId() {
  try {
    return localStorage.getItem(CART_ID_KEY);
  } catch {
    return null;
  }
}

function writeCartId(id: string | null) {
  try {
    if (id) localStorage.setItem(CART_ID_KEY, id);
    else localStorage.removeItem(CART_ID_KEY);
  } catch {
    /* ignore */
  }
}

type CartState = {
  cart: Cart | null;
  busy: boolean;
  ready: boolean;
  hydrate: () => Promise<void>;
  addItem: (variantId: string, quantity?: number) => Promise<void>;
  setLineQty: (lineId: string, quantity: number) => Promise<void>;
  removeLine: (lineId: string) => Promise<void>;
  /** Drops the local cart after a completed order. */
  clear: () => void;
};

/** Fire-and-forget mirror of the cart into Supabase (never blocks the UI). */
function persist(cart: Cart | null) {
  void saveCartSnapshot({
    cart_id: cart?.id ?? null,
    checkout_url: cart?.checkoutUrl ?? null,
    total_quantity: cart?.totalQuantity ?? 0,
    subtotal: cart?.subtotal ?? null,
    currency: cart?.currency ?? null,
    items:
      cart?.lines.map((l) => ({
        lineId: l.id,
        quantity: l.quantity,
        title: l.title,
        variantId: l.variantId,
        lineTotal: l.lineTotal,
      })) ?? [],
  });
}

export const useCartStore = create<CartState>((set, get) => ({
  cart: null,
  busy: false,
  ready: false,

  hydrate: async () => {
    const id = readCartId();
    if (!id) {
      set({ ready: true });
      return;
    }
    try {
      const cart = await cartFetch(id);
      if (!cart) writeCartId(null);
      set({ cart, ready: true });
    } catch (error) {
      console.error("Failed to restore cart", error);
      set({ ready: true });
    }
  },

  addItem: async (variantId, quantity = 1) => {
    set({ busy: true });
    try {
      const existing = get().cart;
      const cart = existing
        ? await cartLinesAdd(existing.id, [{ merchandiseId: variantId, quantity }])
        : await cartCreate([{ merchandiseId: variantId, quantity }]);
      if (cart) {
        writeCartId(cart.id);
        set({ cart });
        persist(cart);
      }
    } finally {
      set({ busy: false });
    }
  },

  setLineQty: async (lineId, quantity) => {
    const cart = get().cart;
    if (!cart) return;
    set({ busy: true });
    try {
      const next =
        quantity <= 0
          ? await cartLinesRemove(cart.id, [lineId])
          : await cartLinesUpdate(cart.id, [{ id: lineId, quantity }]);
      if (next) {
        set({ cart: next });
        persist(next);
      }
    } finally {
      set({ busy: false });
    }
  },

  clear: () => {
    writeCartId(null);
    set({ cart: null, ready: true });
    persist(null);
  },

  removeLine: async (lineId) => {
    const cart = get().cart;
    if (!cart) return;
    set({ busy: true });
    try {
      const next = await cartLinesRemove(cart.id, [lineId]);
      if (next) {
        set({ cart: next });
        persist(next);
      }
    } finally {
      set({ busy: false });
    }
  },
}));

export const useCartCount = () =>
  useCartStore((s) => s.cart?.totalQuantity ?? 0);
