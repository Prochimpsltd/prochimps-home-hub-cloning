import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { ProductCard } from "@/components/site/ProductCard";
import { SiteShell } from "@/components/site/SiteShell";
import { formatMoney } from "@/lib/shopify";
import { computeTotals, DELIVERY_FEE, FREE_DELIVERY_FROM } from "@/lib/order-totals";
import { productsQuery } from "@/lib/shopify-queries";
import { useCartStore } from "@/stores/cartStore";

const TITLE = "Your cart — ProChimps";
const DESC =
  "Review the appliances, electronics and furniture in your ProChimps cart and check out securely.";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const cart = useCartStore((s) => s.cart);
  const ready = useCartStore((s) => s.ready);
  const busy = useCartStore((s) => s.busy);
  const setLineQty = useCartStore((s) => s.setLineQty);
  const removeLine = useCartStore((s) => s.removeLine);
  const suggestions = useQuery(productsQuery({ key: "cart-suggestions", first: 14 })).data ?? [];

  const lines = cart?.lines ?? [];
  const currency = cart?.currency ?? "EUR";
  const totals = computeTotals({
    subtotal: cart?.subtotal ?? 0,
    total: cart?.total ?? cart?.subtotal ?? 0,
    tax: cart?.tax ?? null,
    currency,
  });

  return (
    <SiteShell crumbs={[{ label: "Cart" }]}>
      {!ready ? (
        <section className="bg-background p-10 text-center shadow-card">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-brand" aria-hidden />
          <p className="mt-3 text-sm text-muted-foreground">Loading your cart…</p>
        </section>
      ) : lines.length === 0 ? (
        <section className="bg-background p-10 text-center shadow-card">
          <ShoppingCart className="mx-auto h-12 w-12 text-muted-foreground" aria-hidden />
          <h1 className="mt-4 text-2xl font-black">Your cart is empty</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Browse today's deals and add something you love.
          </p>
          <Link
            to="/deals"
            className="mt-5 inline-block rounded-full bg-brand-gradient px-6 py-2.5 text-sm font-bold text-brand-foreground"
          >
            Shop today's deals
          </Link>
        </section>
      ) : (
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_320px]">
          <section className="bg-background p-4 shadow-card">
            <h1 className="text-2xl font-black">Shopping cart</h1>
            <ul className="mt-3 divide-y divide-border">
              {lines.map((l) => (
                <li
                  key={l.id}
                  className="grid animate-fade-in grid-cols-[88px_minmax(0,1fr)] gap-3 py-4 sm:grid-cols-[112px_minmax(0,1fr)_auto]"
                >
                  <Link to="/p/$id" params={{ id: l.handle }} className="shrink-0">
                    <img
                      src={l.image ?? ""}
                      alt={l.title}
                      loading="lazy"
                      className="aspect-square w-full rounded bg-surface object-contain"
                    />
                  </Link>
                  <div className="min-w-0">
                    <Link
                      to="/p/$id"
                      params={{ id: l.handle }}
                      className="line-clamp-2 text-sm font-medium hover:text-brand hover:underline"
                    >
                      {l.title}
                    </Link>
                    {l.variantTitle && l.variantTitle !== "Default Title" && (
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {l.variantTitle}
                      </p>
                    )}
                    <p className="mt-1 text-xs font-bold text-brand">In stock</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <div className="flex items-center rounded-full border border-border">
                        <button
                          aria-label="Decrease quantity"
                          disabled={busy || l.quantity <= 1}
                          onClick={() => setLineQty(l.id, l.quantity - 1)}
                          className="grid h-8 w-8 place-items-center rounded-full hover:bg-surface disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          <Minus className="h-3.5 w-3.5" aria-hidden />
                        </button>
                        <span className="w-7 text-center text-sm font-bold">
                          {l.quantity}
                        </span>
                        <button
                          aria-label="Increase quantity"
                          disabled={busy}
                          onClick={() => setLineQty(l.id, l.quantity + 1)}
                          className="grid h-8 w-8 place-items-center rounded-full hover:bg-surface disabled:opacity-50"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden />
                        </button>
                      </div>
                      <button
                        disabled={busy}
                        onClick={() => removeLine(l.id)}
                        className="flex items-center gap-1 text-xs font-medium text-link hover:text-deal disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden /> Remove
                      </button>
                    </div>
                  </div>
                  <p className="text-right text-base font-black text-deal sm:text-lg">
                    {formatMoney(l.lineTotal, l.currency)}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          <aside className="self-start bg-background p-4 shadow-card lg:sticky lg:top-40">
            <p className="text-sm">
              Subtotal ({cart?.totalQuantity} items):{" "}
              <span className="text-xl font-black text-deal">
                {formatMoney(totals.goods, currency)}
              </span>
            </p>
            <div className="mt-2 space-y-1 text-xs">
              <p className="flex justify-between text-muted-foreground">
                <span>Delivery</span>
                {totals.freeDelivery ? (
                  <span className="font-bold text-brand">FREE</span>
                ) : (
                  <span className="font-bold text-foreground">
                    {formatMoney(totals.delivery, currency)}
                  </span>
                )}
              </p>
              <p className="flex justify-between text-muted-foreground">
                <span>VAT (18%) included</span>
                <span>{formatMoney(totals.tax, currency)}</span>
              </p>
              <p className="flex items-baseline justify-between border-t border-border pt-1.5 text-sm font-bold">
                <span>Order total</span>
                <span className="text-lg font-black text-deal">
                  {formatMoney(totals.grandTotal, currency)}
                </span>
              </p>
              {!totals.freeDelivery && (
                <p className="text-[11px] text-muted-foreground">
                  Spend {formatMoney(FREE_DELIVERY_FROM - totals.goods, currency)} more to skip the{" "}
                  {formatMoney(DELIVERY_FEE, currency)} delivery fee.
                </p>
              )}
            </div>
            <Link
              to="/checkout"
              className="mt-4 block w-full rounded-full bg-brand-gradient py-3 text-center text-sm font-bold text-brand-foreground transition-transform hover:opacity-90 active:scale-95"
            >
              Proceed to secure checkout
            </Link>

            <Link
              to="/departments"
              className="mt-2 block w-full rounded-full border border-border py-2.5 text-center text-sm font-bold hover:bg-surface"
            >
              Continue shopping
            </Link>
          </aside>
        </div>
      )}

      {suggestions.length > 0 && (
        <section className="defer-paint mt-3 bg-background p-4 shadow-card">
          <h2 className="text-lg font-bold">Customers also bought</h2>
          <div className="no-scrollbar mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1">
            {suggestions.map((p) => (
              <div key={p.id} className="snap-start">
                <ProductCard p={p} />
              </div>
            ))}
          </div>
        </section>
      )}
    </SiteShell>
  );
}
