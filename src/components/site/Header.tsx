import { Link, useNavigate } from "@tanstack/react-router";
import {
  Heart,
  Menu,
  Search,
  ShoppingCart,
  User,
  ChevronDown,
  X,
  Eye,
  EyeOff,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import logo from "@/assets/prochimps-logo-light.png.asset.json";
import { useQuery } from "@tanstack/react-query";
import { collectionsQuery, searchQuery } from "@/lib/shopify-queries";
import type { Product } from "@/lib/shopify";
import { useStore } from "@/lib/store";
import { siteConfigQuery } from "@/lib/site-config";
import { SmartLink } from "./SmartLink";
import { useCartStore } from "@/stores/cartStore";

type Mode = "full" | "search" | "hidden";

function useHeaderMode(enabled: boolean): Mode {
  const [mode, setMode] = useState<Mode>("full");
  const lastY = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    lastY.current = window.scrollY;
    let raf = 0;

    const settle = () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        if (window.scrollY < 80) setMode("full");
        else setMode(enabled ? "search" : "hidden");
      }, 220);
    };

    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const y = window.scrollY;
        const dy = y - lastY.current;
        lastY.current = y;
        if (y < 80) setMode("full");
        else if (dy > 4) setMode("hidden");
        else if (dy < -4) setMode(enabled ? "search" : "hidden");
        settle();
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (timer.current) clearTimeout(timer.current);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [enabled]);

  return mode;
}

/** Static site pages that can match a query. */
const SITE_PAGES: Array<{ label: string; to: string; keywords: string }> = [
  { label: "All departments", to: "/departments", keywords: "departments categories browse all" },
  { label: "Today's deals", to: "/deals", keywords: "deals discount offers sale clearance" },
  { label: "Your cart", to: "/cart", keywords: "cart basket bag checkout" },
  { label: "Checkout", to: "/checkout", keywords: "checkout pay payment order" },
  { label: "Wishlist", to: "/wishlist", keywords: "wishlist saved favourites" },
];

/** Amazon-style relevance: title hit > vendor/type hit > description hit. */
function rankProducts(products: Product[], term: string) {
  const t = term.toLowerCase();
  const score = (p: Product) => {
    const title = p.title.toLowerCase();
    if (title.startsWith(t)) return 0;
    if (title.includes(t)) return 1;
    if (`${p.vendor} ${p.productType}`.toLowerCase().includes(t)) return 2;
    if (p.description.toLowerCase().includes(t)) return 3;
    return 4;
  };
  return [...products].sort((a, b) => score(a) - score(b)).slice(0, 6);
}

function SearchBar({ dark = false }: { dark?: boolean }) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  // Debounce so typing streams results without hammering the API.
  useEffect(() => {
    const id = setTimeout(() => setTerm(q.trim()), 180);
    return () => clearTimeout(id);
  }, [q]);

  useEffect(() => {
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
    };
  }, []);

  const { data: hits = [], isFetching } = useQuery({
    ...searchQuery(term),
    enabled: term.length > 1,
  });
  const { data: collections = [] } = useQuery(collectionsQuery());

  const lower = term.toLowerCase();
  const products = term.length > 1 ? rankProducts(hits, term) : [];
  const cats =
    term.length > 1
      ? collections.filter((c) => c.title.toLowerCase().includes(lower)).slice(0, 4)
      : [];
  const pages =
    term.length > 1
      ? SITE_PAGES.filter(
          (p) =>
            p.label.toLowerCase().includes(lower) || p.keywords.includes(lower),
        ).slice(0, 3)
      : [];
  const hasAny = products.length + cats.length + pages.length > 0;

  return (
    <div ref={wrap} className="relative w-full min-w-0">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          setOpen(false);
          navigate({ to: "/search", search: { q } });
        }}
        className={`flex h-10 w-full min-w-0 overflow-hidden rounded-md bg-background ${
          dark ? "ring-1 ring-white/20" : "ring-1 ring-border"
        } focus-within:ring-2 focus-within:ring-brand`}
      >
        <label className="hidden shrink-0 items-center gap-1 border-r border-border bg-surface px-3 text-xs font-medium text-foreground sm:flex">
          <span>All</span>
          <ChevronDown className="h-3 w-3" aria-hidden />
        </label>
        <input
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
          }}
          aria-label="Search ProChimps"
          placeholder="Search appliances, furniture, electronics…"
          className="site-search-input min-w-0 flex-1 bg-transparent px-3 text-sm outline-none placeholder:text-muted-foreground"
        />
        <button
          type="submit"
          aria-label="Search"
          className="grid w-12 shrink-0 place-items-center bg-brand-gradient text-brand-foreground"
        >
          <Search className="h-5 w-5" aria-hidden />
        </button>
      </form>

      {open && term.length > 1 && (
        <div className="absolute inset-x-0 top-11 z-50 max-h-[70vh] overflow-y-auto rounded-lg border border-border bg-background py-1 text-foreground shadow-lg">
          {isFetching && !hasAny && (
            <p className="px-3 py-3 text-sm text-muted-foreground">Searching…</p>
          )}
          {products.map((p) => (
            <Link
              key={p.id}
              to="/p/$id"
              params={{ id: p.handle }}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 px-3 py-2 hover:bg-surface"
            >
              {p.image && (
                <img
                  src={p.image}
                  alt=""
                  width={36}
                  height={36}
                  loading="lazy"
                  className="h-9 w-9 shrink-0 rounded object-cover"
                />
              )}
              <span className="min-w-0 flex-1 truncate text-sm">{p.title}</span>
              <span className="shrink-0 text-xs font-bold text-deal">
                {p.currency === "EUR" ? "€" : ""}
                {p.price.toFixed(2)}
              </span>
            </Link>
          ))}
          {cats.length > 0 && (
            <p className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
              Categories
            </p>
          )}
          {cats.map((c) => (
            <Link
              key={c.handle}
              to="/c/$slug"
              params={{ slug: c.handle }}
              onClick={() => setOpen(false)}
              className="block truncate px-3 py-2 text-sm hover:bg-surface"
            >
              {c.title}
            </Link>
          ))}
          {pages.length > 0 && (
            <p className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
              Pages
            </p>
          )}
          {pages.map((p) => (
            <SmartLink
              key={p.to}
              href={p.to}
              target="same"
              onClick={() => setOpen(false)}
              className="block truncate px-3 py-2 text-sm hover:bg-surface"
            >
              {p.label}
            </SmartLink>
          ))}
          {!isFetching && !hasAny && (
            <p className="px-3 py-3 text-sm text-muted-foreground">
              No quick matches — press enter to search everything.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function Header() {
  const { wishlist, showSearchOnScroll, setShowSearchOnScroll } = useStore();
  const cartCount = useCartStore((s) => s.cart?.totalQuantity ?? 0);
  const { data: departments = [] } = useQuery(collectionsQuery());
  const { data: siteConfig } = useQuery(siteConfigQuery());
  const menu = (siteConfig?.menu ?? []).filter((m) => m.visible && m.label);
  const [menuOpen, setMenuOpen] = useState(false);
  const mode = useHeaderMode(showSearchOnScroll);

  const translate =
    mode === "full"
      ? "translate-y-0"
      : mode === "search"
        ? "-translate-y-[var(--pc-topbar-h)] lg:translate-y-0"
        : "-translate-y-full";


  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-transform duration-300 ease-out will-change-transform ${translate}`}
        style={{ ["--pc-topbar-h" as string]: "56px" }}
      >
        {/* Top bar — dark, Amazon style: logo · search · actions in one row */}
        <div className="bg-ink text-ink-foreground shadow-card">
          <div className="mx-auto flex h-14 max-w-[1500px] items-center gap-2 px-2 sm:px-4 lg:gap-4">
            <div className="flex min-w-0 items-center gap-1">
              <button
                type="button"
                aria-label="Open menu"
                onClick={() => setMenuOpen(true)}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-md hover:bg-white/10 lg:hidden"
              >
                <Menu className="h-6 w-6" aria-hidden />
              </button>
              <Link
                to="/"
                className="flex shrink-0 items-center rounded-md px-1 py-1 hover:opacity-90"
              >
                <img
                  src={logo.url}
                  alt="ProChimps"
                  width={170}
                  height={53}
                  className="h-8 w-auto sm:h-9"
                  fetchPriority="high"
                />
              </Link>
            </div>

            {/* Inline search on desktop */}
            <div className="hidden min-w-0 flex-1 lg:block">
              <SearchBar dark />
            </div>

            <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:gap-1 lg:ml-0">
              <button
                type="button"
                aria-label={
                  showSearchOnScroll
                    ? "Hide search bar while scrolling"
                    : "Show search bar while scrolling"
                }
                title={
                  showSearchOnScroll
                    ? "Search bar shows while scrolling — click to keep it hidden"
                    : "Search bar stays hidden while scrolling — click to show it"
                }
                onClick={() => setShowSearchOnScroll(!showSearchOnScroll)}
                className="grid h-10 w-10 place-items-center rounded-md text-ink-foreground/70 hover:bg-white/10 hover:text-ink-foreground"
              >
                {showSearchOnScroll ? (
                  <Eye className="h-5 w-5" aria-hidden />
                ) : (
                  <EyeOff className="h-5 w-5" aria-hidden />
                )}
              </button>
              <Link
                to="/departments"
                className="hidden items-center gap-1 rounded-md px-2 py-1.5 text-xs hover:bg-white/10 md:flex"
              >
                <User className="h-4 w-4" aria-hidden />
                <span className="leading-tight">
                  <span className="block text-ink-foreground/70">Shop all</span>
                  <span className="block font-bold">Departments</span>
                </span>
              </Link>

              <Link
                to="/wishlist"
                aria-label="Wishlist"
                className="relative grid h-10 w-10 place-items-center rounded-md hover:bg-white/10"
              >
                <Heart className="h-5 w-5" aria-hidden />
                {wishlist.length > 0 && (
                  <span className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-deal px-1 text-[10px] font-bold text-brand-foreground">
                    {wishlist.length}
                  </span>
                )}
              </Link>
              <Link
                to="/cart"
                aria-label="Cart"
                className="relative flex h-10 items-center gap-1 rounded-md px-2 hover:bg-white/10"
              >
                <span className="relative">
                  <ShoppingCart className="h-6 w-6" aria-hidden />
                  <span className="absolute -right-1.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-deal px-1 text-[10px] font-bold text-brand-foreground">
                    {cartCount}
                  </span>
                </span>
                <span className="hidden text-sm font-bold sm:block">Cart</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Search row — mobile/tablet only (desktop has it inline above) */}
        <div className="bg-ink px-2 pb-2 sm:px-4 lg:hidden">
          <div className="mx-auto max-w-[1500px]">
            <SearchBar dark />
          </div>
        </div>


        <nav
          aria-label="Departments"
          className="bg-ink-2 text-ink-foreground no-scrollbar overflow-x-auto"
        >
          <ul className="mx-auto flex max-w-[1500px] items-center gap-1 px-2 py-1.5 text-sm sm:px-4">
            <li className="hidden lg:block">
              <button
                onClick={() => setMenuOpen(true)}
                className="flex items-center gap-1.5 whitespace-nowrap rounded px-2 py-1 font-bold hover:bg-white/10"
              >
                <Menu className="h-4 w-4" aria-hidden /> All
              </button>
            </li>
            {menu.map((l) => (
              <li key={l.id}>
                <SmartLink
                  href={l.href}
                  target={l.target}
                  className="block whitespace-nowrap rounded px-2 py-1 hover:bg-white/10"
                >
                  {l.label}
                </SmartLink>
              </li>
            ))}

          </ul>
        </nav>
      </header>

      {/* Spacer matching the full header height */}
      <div aria-hidden className="h-[142px] lg:h-[92px]" />


      {menuOpen && (
        <div className="fixed inset-0 z-[60]">
          <button
            aria-label="Close menu"
            className="absolute inset-0 animate-fade-in bg-black/60"
            onClick={() => setMenuOpen(false)}
          />
          <div className="absolute left-0 top-0 h-full w-[86%] max-w-sm animate-in slide-in-from-left duration-300 overflow-y-auto bg-background shadow-2xl">
            <div className="flex items-center justify-between gap-2 bg-ink px-4 py-3 text-ink-foreground">
              <span className="flex items-center gap-2 font-bold">
                <User className="h-5 w-5" aria-hidden /> Shop all departments
              </span>
              <button aria-label="Close menu" onClick={() => setMenuOpen(false)}>
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>
            <div className="p-4">
              {menu.length > 0 && (
                <>
                  <h2 className="mb-2 text-base font-bold">Browse</h2>
                  <ul className="divide-y divide-border">
                    {menu.map((item) => (
                      <li key={item.id} className="py-1.5">
                        <SmartLink
                          href={item.href}
                          target={item.target}
                          className="block py-1 text-left text-sm font-bold hover:text-brand"
                        >
                          {item.label}
                        </SmartLink>
                        {item.children.filter((c) => c.visible && c.label).length > 0 && (
                          <ul className="mb-1 ml-3 mt-0.5">
                            {item.children
                              .filter((c) => c.visible && c.label)
                              .map((child) => (
                                <li key={child.id}>
                                  <SmartLink
                                    href={child.href || "/departments"}
                                    target={child.target}
                                    className="block py-1.5 text-sm text-muted-foreground hover:text-brand"
                                  >
                                    {child.label}
                                  </SmartLink>
                                </li>
                              ))}
                          </ul>
                        )}
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <h2 className="mb-2 mt-5 text-base font-bold">Shop by Department</h2>

              <ul className="divide-y divide-border">
                {departments.map((d) => (
                  <li key={d.handle}>
                    <Link
                      to="/c/$slug"
                      params={{ slug: d.handle }}
                      onClick={() => setMenuOpen(false)}
                      className="block py-2.5 text-left text-sm hover:text-brand"
                    >
                      {d.title}
                    </Link>
                  </li>
                ))}
              </ul>
              <h2 className="mb-2 mt-5 text-base font-bold">Help</h2>
              <ul className="divide-y divide-border">
                {[
                  { label: "All departments", to: "/departments" },
                  { label: "Your wishlist", to: "/wishlist" },
                  { label: "Your cart", to: "/cart" },
                  { label: "Today's deals", to: "/deals" },
                ].map((i) => (
                  <li key={i.to}>
                    <Link
                      to={i.to}
                      onClick={() => setMenuOpen(false)}
                      className="block py-2.5 text-sm hover:text-brand"
                    >
                      {i.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
