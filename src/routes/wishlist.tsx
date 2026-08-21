import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Heart, Trash2 } from "lucide-react";
import { ProductCard } from "@/components/site/ProductCard";
import { SiteShell } from "@/components/site/SiteShell";
import { formatMoney } from "@/lib/shopify";
import { productsQuery } from "@/lib/shopify-queries";
import { useStore } from "@/lib/store";

const TITLE = "Your wishlist — ProChimps";
const DESC = "Saved appliances, electronics and furniture you're keeping an eye on.";

export const Route = createFileRoute("/wishlist")({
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
  component: WishlistPage,
});

function WishlistPage() {
  const { wishlist, toggleWishlist } = useStore();
  const popular = useQuery(productsQuery({ key: "wishlist-popular", first: 14 })).data ?? [];

  return (
    <SiteShell crumbs={[{ label: "Wishlist" }]}>
      <section className="bg-background p-4 shadow-card sm:p-5">
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-black">Your wishlist</h1>
          <p className="text-sm text-muted-foreground">
            {wishlist.length} saved {wishlist.length === 1 ? "item" : "items"}
          </p>
        </div>

        {wishlist.length === 0 ? (
          <div className="py-10 text-center">
            <Heart className="mx-auto h-12 w-12 text-muted-foreground" aria-hidden />
            <p className="mt-3 text-sm text-muted-foreground">
              Tap the heart on any product to save it here.
            </p>
            <Link
              to="/deals"
              className="mt-5 inline-block rounded-full bg-brand-gradient px-6 py-2.5 text-sm font-bold text-brand-foreground"
            >
              Find something you love
            </Link>
          </div>
        ) : (
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {wishlist.map((w) => (
              <li
                key={w.handle}
                className="flex animate-fade-in flex-col bg-surface p-3 shadow-card"
              >
                <Link to="/p/$id" params={{ id: w.handle }} className="group">
                  <img
                    src={w.image ?? ""}
                    alt={w.title}
                    loading="lazy"
                    className="aspect-square w-full bg-background object-contain transition-transform duration-300 group-hover:scale-105"
                  />
                  <span className="mt-2 line-clamp-2 block text-sm font-medium group-hover:text-brand">
                    {w.title}
                  </span>
                </Link>
                <p className="mt-1 text-base font-black text-deal">
                  {formatMoney(w.price, w.currency)}
                </p>
                <div className="mt-2 flex gap-2">
                  <Link
                    to="/p/$id"
                    params={{ id: w.handle }}
                    className="flex-1 rounded-full bg-brand-gradient py-2 text-center text-xs font-bold text-brand-foreground"
                  >
                    View
                  </Link>
                  <button
                    aria-label="Remove from wishlist"
                    onClick={() => toggleWishlist(w)}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-border hover:bg-background"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {popular.length > 0 && (
        <section className="defer-paint mt-3 bg-background p-4 shadow-card">
          <h2 className="text-lg font-bold">Popular right now</h2>
          <div className="no-scrollbar mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1">
            {popular.map((p) => (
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
