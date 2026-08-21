import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import heroBanner from "@/assets/hero-banner.jpg";
import { Header } from "@/components/site/Header";
import { Hero } from "@/components/site/Hero";
import { CollectionCard } from "@/components/site/CollectionCard";
import { ProductRail } from "@/components/site/ProductRail";
import { Footer } from "@/components/site/Footer";
import { supabase } from "@/integrations/supabase/client";
import {
  collectionQuery,
  collectionTilesQuery,
  collectionsQuery,
  productsQuery,
} from "@/lib/shopify-queries";
import { configHandles, siteConfigQuery } from "@/lib/site-config";

const TITLE = "ProChimps — Electronics, Appliances & Furniture in Malta";
const DESC =
  "Shop air conditioners, fridges, freezers, washing machines, TVs, chairs and desks at ProChimps Malta. Live stock, real prices, fast delivery.";

const bestSellers = productsQuery({ key: "best-sellers", first: 20 });
const newest = productsQuery({ key: "newest", first: 20, sortKey: "CREATED_AT", reverse: true });
const airCon = collectionQuery("air-conditioners", 20);
const kitchen = collectionQuery("kitchen-and-home-appliances", 20);
const allCollections = collectionsQuery();
const config = siteConfigQuery();

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "preload", as: "image", href: heroBanner, fetchPriority: "high" }],
  }),
  loader: async ({ context }) => {
    const cfg = await context.queryClient.ensureQueryData(config);
    await Promise.all([
      context.queryClient.ensureQueryData(bestSellers),
      context.queryClient.ensureQueryData(newest),
      context.queryClient.ensureQueryData(airCon),
      context.queryClient.ensureQueryData(kitchen),
      context.queryClient.ensureQueryData(allCollections),
      context.queryClient.ensureQueryData(collectionTilesQuery(configHandles(cfg))),
    ]);
  },
  component: Index,
});

function Index() {
  const qc = useQueryClient();
  const cfg = useSuspenseQuery(config).data;
  const best = useSuspenseQuery(bestSellers).data;
  const fresh = useSuspenseQuery(newest).data;
  const ac = useSuspenseQuery(airCon).data;
  const kit = useSuspenseQuery(kitchen).data;
  const departments = useSuspenseQuery(allCollections).data;
  const resolved = useQuery(collectionTilesQuery(configHandles(cfg))).data ?? {};

  // Live sync: an admin publish updates every open home page instantly.
  useEffect(() => {
    const channel = supabase
      .channel("site-config-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "site_config" },
        () => void qc.invalidateQueries({ queryKey: ["site-config"] }),
      )
      .subscribe();
    return () => void supabase.removeChannel(channel);
  }, [qc]);

  const cards = cfg.cards.filter((c) => c.visible);
  const quick = cfg.quick.order
    .filter((h) => !cfg.quick.hidden.includes(h))
    .map((h) => resolved[h])
    .filter((c): c is NonNullable<typeof c> => !!c && !!c.image);

  return (
    <div className="min-h-screen bg-surface text-foreground">
      <Header />
      <main>
        <Hero banner={cfg.banner} />

        {/* Desktop has no banner, so tiles begin below the navigation without overlap. */}
        <div className="relative z-10 mx-auto mt-3 max-w-[1500px] px-2 sm:px-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {cards.slice(0, 4).map((c) => (
              <CollectionCard key={c.id} card={c} resolved={resolved} />
            ))}
          </div>
        </div>

        <div className="mx-auto mt-3 max-w-[1500px] space-y-3 px-2 pb-6 sm:px-4">
          {quick.length > 0 && (
            <section className="bg-background p-4 shadow-card">
              <h2 className="text-lg font-bold">Shop by category</h2>
              <div className="no-scrollbar mt-3 flex gap-4 overflow-x-auto pb-1">
                {quick.map((c) => (
                  <Link
                    key={c.handle}
                    to="/c/$slug"
                    params={{ slug: c.handle }}
                    className="w-[84px] shrink-0 text-center"
                  >
                    <img
                      src={c.image}
                      alt={c.title}
                      width={512}
                      height={512}
                      loading="lazy"
                      decoding="async"
                      className="h-[84px] w-[84px] rounded-full bg-surface object-cover ring-1 ring-border transition-transform hover:scale-105"
                    />
                    <span className="mt-1.5 block text-xs font-medium">{c.title}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <ProductRail
            eyebrow="⭐ Shoppers' favourites"
            title="Super Savers"
            blurb="Our best-selling appliances and electronics, in stock right now."
            products={best}
            moreTo="/deals"
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {cards.slice(4).map((c) => (
              <CollectionCard key={c.id} card={c} resolved={resolved} />
            ))}
          </div>

          <ProductRail
            eyebrow="Stay cool"
            title="Air Conditioning"
            blurb="Inverter splits, portables and fans — installed across Malta."
            products={ac?.products ?? []}
            moreTo="/c/air-conditioners"
          />

          <ProductRail
            eyebrow="Just landed"
            title="New Arrivals"
            blurb="The latest products added to the ProChimps range this week."
            products={fresh}
            moreTo="/c/new-arrivals"
          />

          <ProductRail
            eyebrow="Everyday essentials"
            title="Kitchen & Home"
            blurb="Air fryers, kettles, blenders and everything in between."
            products={kit?.products ?? []}
            moreTo="/c/kitchen-and-home-appliances"
          />

          {/* Department directory */}
          <section className="defer-paint bg-background p-4 shadow-card sm:p-5">
            <h2 className="text-lg font-bold">Browse all departments</h2>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-3 lg:grid-cols-5">
              {departments.map((d) => (
                <li key={d.handle}>
                  <Link
                    to="/c/$slug"
                    params={{ slug: d.handle }}
                    className="text-left text-link hover:text-brand hover:underline"
                  >
                    {d.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
