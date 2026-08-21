import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { Flame } from "lucide-react";
import { useMemo, useState } from "react";
import { ProductCard } from "@/components/site/ProductCard";
import { ProductRail } from "@/components/site/ProductRail";
import { SiteShell } from "@/components/site/SiteShell";
import { discountPercent } from "@/lib/shopify";
import { collectionQuery, productsQuery } from "@/lib/shopify-queries";
import { siteConfigQuery } from "@/lib/site-config";

const TITLE = "Today's Deals — live markdowns | ProChimps";
const DESC =
  "Current discounts on air conditioners, fridges, washers, TVs and furniture at ProChimps Malta. Limited stock, real savings.";

const dealsPool = productsQuery({ key: "deals-pool", first: 250 });
const bestSellers = productsQuery({ key: "best-sellers", first: 20 });

export const Route = createFileRoute("/deals")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(dealsPool),
  component: DealsPage,
});

const tabs = ["All deals", "Under €199", "30% off or more", "In stock"] as const;

function DealsPage() {
  const [tab, setTab] = useState<(typeof tabs)[number]>("All deals");
  const pool = useSuspenseQuery(dealsPool).data;
  const best = useSuspenseQuery(bestSellers).data;

  // Admin can wire a Shopify collection to this page; otherwise we show the whole catalogue.
  const handle = useQuery(siteConfigQuery()).data?.pages.dealsHandle ?? "";
  const curated = useQuery({ ...collectionQuery(handle, 100), enabled: Boolean(handle) }).data
    ?.products;

  const discounted = useMemo(() => {
    const source = curated && curated.length > 0 ? curated : pool;
    return [...source].sort((a, b) => discountPercent(b) - discountPercent(a));
  }, [pool, curated]);

  const list = useMemo(() => {
    if (tab === "Under €199") return discounted.filter((p) => p.price < 199);
    if (tab === "30% off or more")
      return discounted.filter((p) => discountPercent(p) >= 30);
    if (tab === "In stock") return discounted.filter((p) => p.available);
    return discounted;
  }, [tab, discounted]);

  const topSaving = discounted[0] ? discountPercent(discounted[0]) : 0;


  return (
    <SiteShell crumbs={[{ label: "Today's Deals" }]}>
      <section className="overflow-hidden bg-brand-gradient p-5 text-brand-foreground shadow-card sm:p-7">
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em]">
          <Flame className="h-4 w-4 animate-pulse" aria-hidden /> Deals of the day
        </p>
        <h1 className="mt-2 text-3xl font-black sm:text-4xl">
          {topSaving > 0 ? `Save up to ${topSaving}%` : "Today's best prices"}
        </h1>
        <p className="mt-1.5 max-w-lg text-sm font-medium opacity-90">
          Live markdowns straight from our stock across appliances, electronics and
          furniture.
        </p>
      </section>

      <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto bg-background p-3 shadow-card">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-bold transition-colors ${
              tab === t
                ? "bg-ink text-ink-foreground"
                : "border border-border hover:bg-surface"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="mt-3">
        <ProductRail
          eyebrow="⭐ Shoppers' favourites"
          title="Super Savers"
          blurb="Our best-selling products right now."
          products={best}
        />
      </div>

      <section className="mt-3 bg-background p-4 shadow-card">
        <h2 className="text-lg font-bold">
          {tab}{" "}
          <span className="text-sm font-normal text-muted-foreground">
            ({list.length} products)
          </span>
        </h2>
        {list.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Nothing here right now —{" "}
            <button
              onClick={() => setTab("All deals")}
              className="text-link hover:underline"
            >
              see all deals
            </button>
            .
          </p>
        ) : (
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {list.slice(0, 60).map((p) => (
              <ProductCard key={p.id} p={p} full />
            ))}
          </div>
        )}
      </section>

      <section className="defer-paint mt-3 bg-background p-4 text-center shadow-card">
        <p className="text-sm text-muted-foreground">Looking for something specific?</p>
        <Link
          to="/departments"
          className="mt-3 inline-block rounded-full border border-border px-6 py-2.5 text-sm font-bold hover:bg-surface"
        >
          Browse all departments
        </Link>
      </section>
    </SiteShell>
  );
}
