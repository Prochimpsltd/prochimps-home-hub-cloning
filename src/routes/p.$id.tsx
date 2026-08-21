import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery, useQuery } from "@tanstack/react-query";
import {
  ChevronRight,
  CreditCard,
  Headphones,
  Heart,
  MapPin,
  RotateCcw,
  ShieldCheck,
  ShoppingBasket,
  Truck,
  Lock,
} from "lucide-react";

import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ProductCard } from "@/components/site/ProductCard";
import { SectionTitle, SiteShell } from "@/components/site/SiteShell";
import { discountPercent, formatMoney } from "@/lib/shopify";
import { productQuery, productsQuery } from "@/lib/shopify-queries";
import { useStore } from "@/lib/store";
import { useCartStore } from "@/stores/cartStore";
import { trackAddToCart, trackViewItem } from "@/lib/analytics";


export const Route = createFileRoute("/p/$id")({
  loader: async ({ params, context }) => {
    const product = await context.queryClient.ensureQueryData(productQuery(params.id));
    if (!product) throw notFound();
    return {
      title: product.title,
      price: formatMoney(product.price, product.currency),
      description: product.description,
      image: product.image,
    };
  },
  head: ({ loaderData }) => {
    if (!loaderData)
      return {
        meta: [
          { title: "Product unavailable — ProChimps" },
          { name: "robots", content: "noindex" },
        ],
      };
    const title = `${loaderData.title} — ${loaderData.price} | ProChimps`;
    const description =
      (loaderData.description || `Buy ${loaderData.title} at ProChimps Malta.`).slice(
        0,
        155,
      );
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "product" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(loaderData.image?.startsWith("https")
          ? [
              { property: "og:image", content: loaderData.image },
              { name: "twitter:image", content: loaderData.image },
            ]
          : []),
      ],
    };
  },
  component: ProductPage,
});

/** "Tomorrow, 21 August" style delivery promise — Amazon's strongest conversion lever. */
function deliveryDate(daysAhead: number) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
}

/** Turns the Shopify description into scannable "About this item" bullets. */
function toBullets(description: string) {
  return description
    .split(/\r?\n|(?<=\.)\s(?=[A-Z0-9])/)
    .map((s) => s.replace(/^[\s•\-*]+/, "").trim())
    .filter((s) => s.length > 12)
    .slice(0, 7);
}

function ProductPage() {
  const navigate = useNavigate({ from: "/p/$id" });
  const { id } = Route.useParams();
  const p = useSuspenseQuery(productQuery(id)).data!;
  const { toggleWishlist, inWishlist } = useStore();
  const addItem = useCartStore((s) => s.addItem);
  const busy = useCartStore((s) => s.busy);

  const [qty, setQty] = useState(1);
  const [variantId, setVariantId] = useState<string>(
    (p.variants.find((v) => v.available) ?? p.variants[0])?.id ?? "",
  );
  const [activeImage, setActiveImage] = useState(0);
  const [zoom, setZoom] = useState({ x: 50, y: 50 });

  const [showSticky, setShowSticky] = useState(false);
  const buyBoxRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setVariantId((p.variants.find((v) => v.available) ?? p.variants[0])?.id ?? "");
    setActiveImage(0);
    setQty(1);
  }, [p.handle, p.variants]);

  const variant = useMemo(
    () => p.variants.find((v) => v.id === variantId) ?? p.variants[0],
    [p.variants, variantId],
  );
  const price = variant?.price ?? p.price;
  const compareAt = variant?.compareAt ?? p.compareAt;
  const off = discountPercent({ price, ...(compareAt ? { compareAt } : {}) });
  const saved = inWishlist(p.handle);
  const sku = variant?.sku ?? p.sku ?? "";
  const bullets = useMemo(() => toBullets(p.description), [p.description]);

  const related =
    useQuery({
      ...productsQuery({
        key: `related-${p.productType || p.vendor}`,
        first: 14,
        query: p.productType ? `product_type:"${p.productType}"` : `vendor:"${p.vendor}"`,
      }),
      enabled: Boolean(p.productType || p.vendor),
    }).data?.filter((r) => r.handle !== p.handle) ?? [];

  useEffect(() => {
    const el = buyBoxRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setShowSticky(entry ? !entry.isIntersecting : false),
      { threshold: 0 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Track product view once per variant.
  useEffect(() => {
    if (!variant) return;
    trackViewItem({
      id: variant.id,
      name: p.title,
      price,
      currency: p.currency,
      brand: p.vendor,
      variant: variant.title,
      category: p.productType,
    });
  }, [p.handle, variant?.id, p.title, price, p.currency, p.vendor, p.productType]);


  const handleAddToCart = async () => {
    if (!variant) return;
    await addItem(variant.id, qty);
    trackAddToCart({
      id: variant.id,
      name: p.title,
      price,
      currency: p.currency,
      quantity: qty,
      brand: p.vendor,
      variant: variant.title,
      category: p.productType,
    });
    toast.success("Added to cart", { description: p.title });
  };

  const handleBuyNow = async () => {
    if (!variant) return;
    await addItem(variant.id, qty);
    trackAddToCart({
      id: variant.id,
      name: p.title,
      price,
      currency: p.currency,
      quantity: qty,
      brand: p.vendor,
      variant: variant.title,
      category: p.productType,
    });
    if (useCartStore.getState().cart) await navigate({ to: "/checkout" });
    else toast.error("Checkout is unavailable right now. Please try again.");
  };


  const images = p.images.length > 0 ? p.images : [p.image ?? ""];
  const inStock = Boolean(variant?.available);

  return (
    <SiteShell crumbs={[{ label: p.title.slice(0, 42) }]}>
      {/* Amazon 3-column product layout: gallery · facts · buy box */}
      <div className="grid gap-4 bg-background p-3 shadow-card lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)_260px] lg:p-4">
        {/* ── Gallery: thumbnail rail left, hero image right (Amazon) ── */}
        <div className="flex gap-3">
          {images.length > 1 && (
            <div className="no-scrollbar hidden max-h-[420px] shrink-0 flex-col gap-2 overflow-y-auto sm:flex">
              {images.map((src, i) => (
                <button
                  key={src + i}
                  onMouseEnter={() => setActiveImage(i)}
                  onClick={() => setActiveImage(i)}
                  aria-label={`View image ${i + 1}`}
                  className={`h-12 w-12 shrink-0 overflow-hidden rounded-md border-2 bg-surface transition-colors ${
                    activeImage === i ? "border-brand" : "border-border hover:border-brand/50"
                  }`}
                >
                  <img
                    src={src}
                    alt=""
                    aria-hidden
                    loading="lazy"
                    className="h-full w-full object-contain"
                  />
                </button>
              ))}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div
              className="group overflow-hidden bg-surface"
              onMouseMove={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                setZoom({
                  x: ((e.clientX - r.left) / r.width) * 100,
                  y: ((e.clientY - r.top) / r.height) * 100,
                });
              }}
            >
              <img
                src={images[activeImage] ?? images[0]}
                alt={p.title}
                width={800}
                height={800}
                fetchPriority="high"
                decoding="async"
                style={{ transformOrigin: `${zoom.x}% ${zoom.y}%` }}
                className="aspect-square w-full object-contain transition-transform duration-200 lg:group-hover:scale-[2.2]"
              />
            </div>
            {images.length > 1 && (
              <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto sm:hidden">
                {images.map((src, i) => (
                  <button
                    key={src + i}
                    onClick={() => setActiveImage(i)}
                    aria-label={`View image ${i + 1}`}
                    className={`h-12 w-12 shrink-0 overflow-hidden rounded-md border-2 bg-surface ${
                      activeImage === i ? "border-brand" : "border-border"
                    }`}
                  >
                    <img src={src} alt="" aria-hidden loading="lazy" className="h-full w-full object-contain" />
                  </button>
                ))}
              </div>
            )}
            <p className="mt-2 hidden text-center text-[11px] text-muted-foreground lg:block">
              Roll over the image to zoom in
            </p>
          </div>

        </div>

        {/* ── Facts column ── */}
        <div className="min-w-0 lg:border-x lg:border-border lg:px-4">
          <h1 className="text-lg font-medium leading-snug sm:text-xl lg:text-2xl">{p.title}</h1>

          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
            {p.vendor && (
              <Link
                to="/search"
                search={{ q: p.vendor }}
                className="font-medium text-link hover:text-brand hover:underline"
              >
                Visit the {p.vendor} Store
              </Link>
            )}
            {sku && (
              <span className="text-muted-foreground">
                SKU: <span className="font-semibold text-foreground">{sku}</span>
              </span>
            )}
          </div>

          <hr className="my-3 border-border" />

          <div className="flex flex-wrap items-baseline gap-2">
            {off > 0 && (
              <span className="text-xl font-medium text-deal">-{off}%</span>
            )}
            <span className="text-3xl font-black">{formatMoney(price, p.currency)}</span>
          </div>
          {compareAt && (
            <p className="mt-0.5 text-xs text-muted-foreground">
              Was:{" "}
              <span className="line-through">{formatMoney(compareAt, p.currency)}</span> · You save{" "}
              <span className="font-bold text-deal">
                {formatMoney(compareAt - price, p.currency)}
              </span>
            </p>
          )}
          <p className="mt-0.5 text-xs text-muted-foreground">
            VAT included. Free delivery across Malta &amp; Gozo.
          </p>

          {/* Trust strip — Amazon's icon row */}
          <div className="mt-4 grid grid-cols-4 gap-1 border-y border-border py-3 text-center">
            {[
              { icon: RotateCcw, label: "15-day returns" },
              { icon: ShieldCheck, label: "2-year warranty" },
              { icon: Truck, label: "Express shipping" },
              { icon: Headphones, label: "After-sales help" },
            ].map((f) => (
              <div key={f.label} className="min-w-0">
                <f.icon className="mx-auto h-5 w-5 text-link" aria-hidden />
                <span className="mt-1 block text-[10px] font-medium leading-tight text-link">
                  {f.label}
                </span>
              </div>
            ))}
          </div>


          {p.variants.length > 1 && (
            <label className="mt-4 block text-[13px] font-bold">
              {p.options[0]?.name ?? "Option"}:
              <select
                value={variantId}
                onChange={(e) => setVariantId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border bg-surface px-2 py-2 text-[13px] font-medium"
              >
                {p.variants.map((v) => (
                  <option key={v.id} value={v.id} disabled={!v.available}>
                    {v.title} — {formatMoney(v.price, v.currency)}
                    {v.available ? "" : " (sold out)"}
                  </option>
                ))}
              </select>
            </label>
          )}

          {bullets.length > 0 && (
            <div className="mt-4">
              <h2 className="text-[15px] font-black">About this item</h2>
              <ul className="mt-2 space-y-1.5 text-[13px] leading-relaxed">
                {bullets.map((b, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-foreground/60" aria-hidden />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* ── Buy box ── */}
        <aside ref={buyBoxRef} className="self-start">
          <div className="rounded-lg border border-border p-3.5">
            <p className="text-2xl font-black">{formatMoney(price * qty, p.currency)}</p>
            {qty > 1 && (
              <p className="mt-0.5 text-[12px] text-muted-foreground">
                {qty} × {formatMoney(price, p.currency)} each
              </p>
            )}

            <p className="mt-2 text-[13px]">
              <span className="text-muted-foreground">FREE delivery </span>
              <span className="font-bold">{deliveryDate(2)}</span>
            </p>
            <p className="mt-1 text-[13px] text-muted-foreground">
              Order today to get the earliest delivery slot.
            </p>
            <p className="mt-2 flex items-start gap-1.5 text-[13px]">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-link" aria-hidden />
              <span className="text-link">Delivering to Malta &amp; Gozo</span>
            </p>

            <p className={`mt-3 text-lg font-bold ${inStock ? "text-brand" : "text-destructive"}`}>
              {inStock ? "In Stock" : "Currently unavailable"}
            </p>

            <label className="mt-3 block text-[13px] font-medium">
              Quantity:
              <select
                value={qty}
                onChange={(e) => setQty(Number(e.target.value))}
                className="ml-2 rounded-lg border border-border bg-surface px-2 py-1.5 text-[13px] font-bold"
              >
                {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>

            <button
              onClick={() => void handleAddToCart()}
              disabled={!inStock || busy}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-brand-gradient py-2.5 text-sm font-black text-brand-foreground transition-transform hover:opacity-90 active:scale-[0.98] disabled:opacity-50"
            >
              <ShoppingBasket className="h-4 w-4" aria-hidden />
              {busy ? "Adding…" : "Add to Cart"}
            </button>
            <button
              onClick={() => void handleBuyNow()}
              disabled={!inStock || busy}
              className="mt-2 w-full rounded-full bg-ink py-2.5 text-sm font-black text-ink-foreground transition-transform hover:opacity-90 active:scale-[0.98] disabled:opacity-50"
            >
              {busy ? "Preparing checkout…" : "Buy Now"}
            </button>

            <ul className="mt-3 space-y-2 border-t border-border pt-3 text-[12px]">
              <li className="flex items-start gap-2">
                <RotateCcw className="mt-0.5 h-3.5 w-3.5 shrink-0 text-link" aria-hidden />
                <span>
                  <Link to="/returns" className="font-bold text-link hover:underline">
                    15 days easy returns
                  </Link>
                </span>
              </li>
              <li className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-link" aria-hidden />
                <span>
                  <span className="font-bold">2 years warranty</span>{" "}
                  <Link to="/returns" className="text-[10px] text-muted-foreground hover:underline">
                    (T&amp;C apply)
                  </Link>
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Truck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-link" aria-hidden />
                <span>
                  <span className="font-bold">Express shipping</span> across Malta &amp; Gozo
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Headphones className="mt-0.5 h-3.5 w-3.5 shrink-0 text-link" aria-hidden />
                <span>
                  <span className="font-bold">After-sales assistance</span> from our Santa Venera
                  service centre
                </span>
              </li>
              <li className="flex items-center gap-2 pt-1 text-muted-foreground">
                <Lock className="h-3.5 w-3.5" aria-hidden /> Secure payment · Sold by ProChimps Ltd
              </li>
            </ul>


            <button
              onClick={() => {
                toggleWishlist({
                  handle: p.handle,
                  title: p.title,
                  ...(p.image ? { image: p.image } : {}),
                  price: p.price,
                  ...(p.compareAt ? { compareAt: p.compareAt } : {}),
                  currency: p.currency,
                });
                toast(saved ? "Removed from wishlist" : "Saved to wishlist");
              }}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-full border border-border py-2 text-[13px] font-bold hover:bg-surface"
            >
              <Heart className={saved ? "h-4 w-4 fill-deal text-deal" : "h-4 w-4"} aria-hidden />
              {saved ? "Saved" : "Add to wishlist"}
            </button>
          </div>

          <div className="mt-3 rounded-lg border border-border p-3.5 text-[12px]">
            <p className="flex items-center gap-2 font-bold">
              <CreditCard className="h-4 w-4 text-brand" aria-hidden /> Ways to pay
            </p>
            <ul className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
              {["Visa", "Mastercard", "Amex", "Apple Pay", "Google Pay", "Cash on delivery"].map(
                (b) => (
                  <li key={b} className="rounded border border-border px-1.5 py-0.5">
                    {b}
                  </li>
                ),
              )}
            </ul>
          </div>
        </aside>
      </div>

      {/* Product information table — Amazon style */}
      <section className="defer-paint mt-3 bg-background p-4 shadow-card">
        <h2 className="text-lg font-black">Product information</h2>
        <dl className="mt-3 divide-y divide-border text-[13px] sm:max-w-2xl">
          {[
            ["Brand", p.vendor || "ProChimps"],
            ["SKU", sku || "—"],
            ["Category", p.productType || "General"],
            ["Selected option", variant?.title ?? "Default"],
            ["Availability", inStock ? "In stock" : "Out of stock"],
            ["Delivery", "Free — Malta & Gozo"],
            ["Returns", "15 days, unused (T&C apply)"],
          ].map(([k, v]) => (
            <div key={k} className="grid grid-cols-[140px_minmax(0,1fr)] gap-3 py-2">
              <dt className="font-bold text-muted-foreground">{k}</dt>
              <dd className="min-w-0 break-words">{v}</dd>
            </div>
          ))}
        </dl>

        {p.description && (
          <div className="mt-5 border-t border-border pt-4">
            <h3 className="text-[15px] font-black">Product description</h3>
            <p className="mt-2 whitespace-pre-line text-[13px] leading-relaxed text-muted-foreground">
              {p.description}
            </p>
          </div>
        )}
      </section>

      {related.length > 0 && (
        <section className="defer-paint mt-3 bg-background p-4 shadow-card">
          <SectionTitle
            title="Customers also viewed"
            sub="Similar products in this department"
            action={
              <Link
                to="/departments"
                className="shrink-0 text-sm font-medium text-link hover:text-brand hover:underline"
              >
                See all <ChevronRight className="inline h-3.5 w-3.5" aria-hidden />
              </Link>
            }
          />
          <div className="no-scrollbar mt-3 flex gap-3 overflow-x-auto pb-1">
            {related.slice(0, 12).map((r) => (
              <ProductCard key={r.id} p={r} />
            ))}
          </div>
        </section>
      )}

      {/* Mobile sticky buy bar */}
      <div
        className={`fixed inset-x-0 bottom-0 z-40 bg-background/95 p-2 shadow-[0_-4px_20px_rgba(0,0,0,0.12)] backdrop-blur transition-transform duration-300 lg:hidden ${
          showSticky ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <div className="mx-auto flex max-w-3xl items-center gap-2">
          <button
            aria-label="Add to cart"
            disabled={!inStock || busy}
            onClick={() => void handleAddToCart()}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-gradient text-brand-foreground shadow-card transition-transform hover:opacity-90 active:scale-90 disabled:opacity-50"
          >
            <ShoppingBasket className="h-5 w-5" aria-hidden />
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-lg font-black">{formatMoney(price * qty, p.currency)}</p>
            <p className="truncate text-[11px] text-muted-foreground">
              {qty > 1 ? `${qty} items · ` : ""}FREE delivery {deliveryDate(2)}
            </p>
          </div>

          <button
            onClick={() => void handleBuyNow()}
            disabled={!inStock || busy}
            className="shrink-0 rounded-full bg-ink px-6 py-3 text-sm font-black text-ink-foreground transition-transform hover:opacity-90 active:scale-95 disabled:opacity-50"
          >
            {busy ? "Preparing…" : "Buy Now"}
          </button>
        </div>
      </div>

      <div className="h-16 lg:hidden" />
    </SiteShell>
  );
}
