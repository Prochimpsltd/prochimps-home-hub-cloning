import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useEffect } from "react";
import { ProductCard } from "@/components/site/ProductCard";
import { SiteShell } from "@/components/site/SiteShell";
import { collectionsQuery, productsQuery, searchQuery } from "@/lib/shopify-queries";
import { trackSearch } from "@/lib/analytics";


export const Route = createFileRoute("/search")({
  validateSearch: (search: Record<string, unknown>) => ({
    q: typeof search["q"] === "string" ? (search["q"] as string) : undefined,
  }),
  head: ({ match }) => {
    const q = match.search.q;
    const title = q ? `"${q}" — search results | ProChimps` : "Search — ProChimps";
    const desc = q
      ? `Products matching "${q}" at ProChimps — appliances, electronics and furniture with fast Malta delivery.`
      : "Search thousands of appliances, electronics and furniture at ProChimps.";
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "robots", content: "noindex" },
      ],
    };
  },
  component: SearchPage,
});

function SearchPage() {
  const { q } = Route.useSearch();
  const term = (q ?? "").trim();
  const lower = term.toLowerCase();

  const { data: results = [], isFetching } = useQuery(searchQuery(term));
  const { data: popular = [] } = useQuery({
    ...productsQuery({ key: "search-popular", first: 16 }),
    enabled: !term,
  });

  const { data: allCollections = [] } = useQuery(collectionsQuery());
  const matchedCats = term
    ? allCollections.filter((c) => c.title.toLowerCase().includes(lower)).slice(0, 12)
    : [];

  useEffect(() => {
    if (!term) return;
    trackSearch(term, {
      products: results.length,
      collections: matchedCats.length,
    });
  }, [term]);



  return (
    <SiteShell crumbs={[{ label: term ? `Search: ${term}` : "Search" }]}>
      <section className="bg-background p-4 shadow-card">
        <h1 className="text-xl font-black sm:text-2xl">
          {term ? (
            <>
              {isFetching ? "Searching" : results.length} results for{" "}
              <span className="text-brand">"{term}"</span>
            </>
          ) : (
            "What are you looking for?"
          )}
        </h1>

        {matchedCats.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {matchedCats.map((c) => (
              <Link
                key={c.handle}
                to="/c/$slug"
                params={{ slug: c.handle }}
                className="rounded-full border border-border px-3 py-1.5 text-xs font-bold hover:bg-surface"
              >
                {c.title}
              </Link>
            ))}
          </div>
        )}

        {isFetching && (
          <p className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Searching our live
            catalogue…
          </p>
        )}

        {term && !isFetching && results.length === 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No matches. Try a broader term like "fridge", "chair" or "TV", or{" "}
            <Link to="/departments" className="text-link hover:underline">
              browse departments
            </Link>
            .
          </p>
        )}

        {results.length > 0 && (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {results.map((p) => (
              <ProductCard key={p.id} p={p} full />
            ))}
          </div>
        )}
      </section>

      {!term && popular.length > 0 && (
        <section className="mt-3 bg-background p-4 shadow-card">
          <h2 className="text-lg font-bold">Popular right now</h2>
          <div className="no-scrollbar mt-3 flex gap-3 overflow-x-auto pb-1">
            {popular.map((p) => (
              <ProductCard key={p.id} p={p} />
            ))}
          </div>
        </section>
      )}
    </SiteShell>
  );
}
