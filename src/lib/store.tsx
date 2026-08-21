import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { addToWishlist, fetchWishlist, removeFromWishlist } from "./supabase-data";

export type WishItem = {
  handle: string;
  title: string;
  image?: string;
  price: number;
  compareAt?: number;
  currency: string;
};

type StoreValue = {
  wishlist: WishItem[];
  toggleWishlist: (p: WishItem) => void;
  inWishlist: (handle: string) => boolean;
  showSearchOnScroll: boolean;
  setShowSearchOnScroll: (v: boolean) => void;
};

const StoreContext = createContext<StoreValue | null>(null);

const WISH_KEY = "prochimps.wishlist.v2";
const PREF_KEY = "prochimps.stickySearch";

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [wishlist, setWishlist] = useState<WishItem[]>([]);
  const [showSearchOnScroll, setShowSearchOnScroll] = useState(true);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const local = read<WishItem[]>(WISH_KEY, []);
    setWishlist(local);
    setShowSearchOnScroll(read<boolean>(PREF_KEY, true));
    setHydrated(true);

    // Merge in whatever this device saved to the database (survives cache clears).
    void fetchWishlist()
      .then((rows) => {
        if (rows.length === 0) return;
        setWishlist((prev) => {
          const seen = new Set(prev.map((w) => w.handle));
          const extra = rows
            .filter((r) => !seen.has(r.product_handle))
            .map<WishItem>((r) => ({
              handle: r.product_handle,
              title: r.title ?? r.product_handle,
              ...(r.image_url ? { image: r.image_url } : {}),
              price: r.price ?? 0,
              currency: r.currency ?? "EUR",
            }));
          return extra.length > 0 ? [...prev, ...extra] : prev;
        });
      })
      .catch((error) => console.error("wishlist sync failed", error));
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem(WISH_KEY, JSON.stringify(wishlist));
  }, [wishlist, hydrated]);

  useEffect(() => {
    if (hydrated) localStorage.setItem(PREF_KEY, JSON.stringify(showSearchOnScroll));
  }, [showSearchOnScroll, hydrated]);

  const toggleWishlist = useCallback((p: WishItem) => {
    setWishlist((prev) => {
      const exists = prev.some((w) => w.handle === p.handle);
      // Persist per device; optimistic UI stays instant.
      void (exists
        ? removeFromWishlist(p.handle)
        : addToWishlist({
            product_handle: p.handle,
            title: p.title,
            ...(p.image ? { image_url: p.image } : {}),
            price: p.price,
            currency: p.currency,
          })
      ).catch((error) => console.error("wishlist save failed", error));
      return exists ? prev.filter((w) => w.handle !== p.handle) : [...prev, p];
    });
  }, []);

  const value = useMemo<StoreValue>(
    () => ({
      wishlist,
      toggleWishlist,
      inWishlist: (handle: string) => wishlist.some((w) => w.handle === handle),
      showSearchOnScroll,
      setShowSearchOnScroll,
    }),
    [wishlist, toggleWishlist, showSearchOnScroll],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
