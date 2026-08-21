import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { SiteShell } from "@/components/site/SiteShell";
import { collectionsQuery } from "@/lib/shopify-queries";

const TITLE = "All departments — appliances, electronics & furniture | ProChimps";
const DESC =
  "Browse every ProChimps department: air conditioning, laundry, refrigeration, kitchen, TV & audio, gaming, office and furniture.";

const query = collectionsQuery();

export const Route = createFileRoute("/departments")({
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
  loader: ({ context }) => context.queryClient.ensureQueryData(query),
  component: DepartmentsPage,
});

function DepartmentsPage() {
  const all = useSuspenseQuery(query).data;
  const list = all.filter((c) => !!c.image);

  return (
    <SiteShell crumbs={[{ label: "All departments" }]}>
      <section className="bg-background p-4 shadow-card sm:p-5">
        <h1 className="text-2xl font-black sm:text-3xl">Shop by department</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {list.length} departments, thousands of products, delivered across Malta.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {list.map((c, i) => (
            <Link
              key={c.handle}
              to="/c/$slug"
              params={{ slug: c.handle }}
              className="group animate-fade-in overflow-hidden bg-surface transition-shadow hover:shadow-card"
              style={{ animationDelay: `${Math.min(i, 12) * 25}ms` }}
            >
              <img
                src={c.image ?? ""}
                alt={c.title}
                width={512}
                height={512}
                loading={i < 8 ? "eager" : "lazy"}
                decoding="async"
                className="aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <span className="block p-2.5">
                <span className="block truncate text-sm font-bold group-hover:text-brand">
                  {c.title}
                </span>
                <span className="mt-0.5 block text-xs text-link group-hover:underline">
                  Shop now
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>
    </SiteShell>
  );
}
