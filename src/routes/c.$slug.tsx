import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { SlidersHorizontal } from "lucide-react";
import { useMemo, useState } from "react";
import { ProductCard } from "@/components/site/ProductCard";
import { SiteShell } from "@/components/site/SiteShell";
import { collectionQuery, collectionsQuery } from "@/lib/shopify-queries";

export const Route = createFileRoute("/c/$slug")({
  loader: async ({ params, context }) => {
    const data = await context.queryClient.ensureQueryData(
      collectionQuery(params.slug, 100),
    );
    if (!data) throw notFound();
    return {
      title: data.collection.title,
      blurb:
        data.collection.description ||
        `Shop ${data.collection.title} at ProChimps with fast Malta delivery.`,
      image: data.collection.image,
    };
  },
  head: ({ loaderData }) => {
    if (!loaderData)
      return {
        meta: [
          { title: "Category unavailable — ProChimps" },
          { name: "robots", content: "noindex" },
        ],
      };
    const title = `${loaderData.title} — Buy online at ProChimps`;
    const description = loaderData.blurb.slice(0, 155);
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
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
  component: CategoryPage,
});

type Sort = "featured" | "price-asc" | "price-desc" | "discount";

const bands = [
  { label: "Under €100", min: 0, max: 99.99 },
  { label: "€100 – €299", min: 100, max: 299.99 },
  { label: "€300 – €699", min: 300, max: 699.99 },
  { label: "€700+", min: 700, max: Infinity },
];

function CategoryPage() {
  const { slug } = Route.useParams();
  const meta = Route.useLoaderData();
  const data = useSuspenseQuery(collectionQuery(slug, 100)).data;
  const { data: siblings = [] } = useQuery(collectionsQuery());
  const all = data?.products ?? [];

  const [sort, setSort] = useState<Sort>("featured");
  const [band, setBand] = useState<number | null>(null);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [brand, setBrand] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const brands = useMemo(
    () =>
      Array.from(new Set(all.map((p) => p.vendor).filter(Boolean)))
        .sort()
        .slice(0, 12),
    [all],
  );

  const products = useMemo(() => {
    let list = all;
    if (inStockOnly) list = list.filter((p) => p.available);
    if (brand) list = list.filter((p) => p.vendor === brand);
    if (band !== null) {
      const b = bands[band]!;
      list = list.filter((p) => p.price >= b.min && p.price <= b.max);
    }
    if (sort === "price-asc") list = [...list].sort((a, b) => a.price - b.price);
    if (sort === "price-desc") list = [...list].sort((a, b) => b.price - a.price);
    if (sort === "discount")
      list = [...list].sort(
        (a, b) =>
          (b.compareAt ? b.compareAt - b.price : 0) -
          (a.compareAt ? a.compareAt - a.price : 0),
      );
    return list;
  }, [all, sort, band, inStockOnly, brand]);

  const Filters = (
    <div className="space-y-5">
      <div>
        <h3 className="text-sm font-bold">Price</h3>
        <ul className="mt-2 space-y-1.5 text-sm">
          {bands.map((b, i) => (
            <li key={b.label}>
              <button
                onClick={() => setBand(band === i ? null : i)}
                className={`text-left transition-colors ${
                  band === i ? "font-bold text-brand" : "text-link hover:text-brand"
                }`}
              >
                {b.label}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h3 className="text-sm font-bold">Availability</h3>
        <label className="mt-2 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="h-4 w-4 accent-[hsl(var(--brand))]"
          />
          In stock only
        </label>
      </div>
      {brands.length > 1 && (
        <div>
          <h3 className="text-sm font-bold">Brand</h3>
          <ul className="mt-2 space-y-1.5 text-sm">
            {brands.map((b) => (
              <li key={b}>
                <button
                  onClick={() => setBrand(brand === b ? null : b)}
                  className={`text-left transition-colors ${
                    brand === b ? "font-bold text-brand" : "text-link hover:text-brand"
                  }`}
                >
                  {b}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div>
        <h3 className="text-sm font-bold">Other departments</h3>
        <ul className="mt-2 space-y-1.5 text-sm">
          {siblings
            .filter((c) => c.handle !== slug)
            .slice(0, 10)
            .map((c) => (
              <li key={c.handle}>
                <Link
                  to="/c/$slug"
                  params={{ slug: c.handle }}
                  className="text-link hover:text-brand hover:underline"
                >
                  {c.title}
                </Link>
              </li>
            ))}
        </ul>
      </div>
    </div>
  );

  return (
    <SiteShell
      crumbs={[{ label: "Departments", to: "/departments" }, { label: meta.title }]}
    >
      <section className="relative overflow-hidden bg-ink p-5 text-ink-foreground shadow-card sm:p-7">
        {meta.image && (
          <img
            src={meta.image}
            alt=""
            aria-hidden
            className="absolute inset-y-0 right-0 hidden h-full w-1/3 object-cover opacity-30 sm:block"
          />
        )}
        <div className="relative max-w-xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-2">
            Department
          </p>
          <h1 className="mt-1 text-2xl font-black sm:text-4xl">{meta.title}</h1>
          <p className="mt-2 line-clamp-3 text-sm text-ink-foreground/80">{meta.blurb}</p>
        </div>
      </section>

      <div className="mt-3 flex items-center justify-between gap-2 bg-background p-3 shadow-card">
        <p className="shrink-0 whitespace-nowrap text-xs text-muted-foreground sm:text-sm">
          <span className="font-bold text-foreground">{products.length}</span> results
        </p>
        <div className="flex min-w-0 items-center justify-end gap-2">
          <button
            onClick={() => setFiltersOpen((v) => !v)}
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-bold lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden /> Filters
          </button>
          <label className="flex min-w-0 items-center gap-1.5 text-xs">
            <span className="hidden text-muted-foreground sm:inline">Sort by</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              aria-label="Sort products"
              className="min-w-0 max-w-[128px] rounded-md border border-border bg-background px-2 py-1.5 text-xs font-medium sm:max-w-none"
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="discount">Biggest savings</option>
            </select>
          </label>
        </div>
      </div>

      {filtersOpen && (
        <div className="mt-3 animate-fade-in bg-background p-4 shadow-card lg:hidden">
          {Filters}
        </div>
      )}

      <div className="mt-3 grid gap-3 lg:grid-cols-[230px_minmax(0,1fr)]">
        <aside className="hidden self-start bg-background p-4 shadow-card lg:block">
          {Filters}
        </aside>
        <div className="grid self-start grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.id} p={p} full />
          ))}
          {products.length === 0 && (
            <p className="col-span-full bg-background p-8 text-center text-sm text-muted-foreground shadow-card">
              No products match those filters. Try widening your price range.
            </p>
          )}
        </div>
      </div>
    </SiteShell>
  );
}
