import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { Tag } from "lucide-react";
import { useMemo } from "react";
import { ProductCard } from "@/components/site/ProductCard";
import { SiteShell } from "@/components/site/SiteShell";
import { discountPercent } from "@/lib/shopify";
import { collectionQuery, productsQuery } from "@/lib/shopify-queries";
import { siteConfigQuery } from "@/lib/site-config";

const TITLE = "Clearance — last-chance stock | ProChimps Malta";
const DESC =
  "Clearance appliances, electronics and furniture at ProChimps Malta. Ex-display and end-of-line stock at reduced prices while it lasts.";

const pool = productsQuery({ key: "clearance-pool", first: 250 });

export const Route = createFileRoute("/clearance")({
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
  loader: ({ context }) => context.queryClient.ensureQueryData(pool),
  component: ClearancePage,
});

function ClearancePage() {
  const all = useSuspenseQuery(pool).data;
  const handle = useQuery(siteConfigQuery()).data?.pages.clearanceHandle ?? "";
  const curated = useQuery({ ...collectionQuery(handle, 100), enabled: Boolean(handle) }).data
    ?.products;

  const list = useMemo(() => {
    if (curated && curated.length > 0) return curated;
    return all
      .filter((p) => p.compareAt && p.compareAt > p.price)
      .sort((a, b) => discountPercent(b) - discountPercent(a));
  }, [all, curated]);

  return (
    <SiteShell crumbs={[{ label: "Clearance" }]}>
      <section className="overflow-hidden bg-ink p-5 text-ink-foreground shadow-card sm:p-7">
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-brand">
          <Tag className="h-4 w-4" aria-hidden /> Clearance
        </p>
        <h1 className="mt-2 text-3xl font-black sm:text-4xl">Last-chance stock</h1>
        <p className="mt-1.5 max-w-lg text-sm opacity-85">
          End-of-line and ex-display appliances, electronics and furniture. Once it is gone, it is
          gone — full warranty still applies.
        </p>
      </section>

      <section className="mt-3 bg-background p-4 shadow-card">
        <h2 className="text-lg font-bold">
          Clearance items{" "}
          <span className="text-sm font-normal text-muted-foreground">
            ({list.length} products)
          </span>
        </h2>
        {list.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No clearance stock right now —{" "}
            <Link to="/deals" className="text-link hover:underline">
              see today's deals
            </Link>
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
    </SiteShell>
  );
}
