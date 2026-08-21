import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useRef } from "react";
import type { Product } from "@/lib/shopify";
import { ProductCard } from "./ProductCard";

export function ProductRail({
  eyebrow,
  title,
  blurb,
  products,
  moreTo,
}: {
  eyebrow: string;
  title: string;
  blurb: string;
  products: Product[];
  moreTo?: string;
}) {
  const rail = useRef<HTMLDivElement>(null);
  const scroll = (dir: 1 | -1) =>
    rail.current?.scrollBy({ left: dir * 420, behavior: "smooth" });

  if (products.length === 0) return null;

  return (
    <section className="defer-paint bg-background p-4 shadow-card sm:p-5">
      <div className="grid gap-4 lg:grid-cols-[220px_minmax(0,1fr)]">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-widest text-brand">
            {eyebrow}
          </p>
          <h2 className="mt-1 text-2xl font-black leading-tight sm:text-3xl">{title}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{blurb}</p>
          {moreTo && (
            <Link
              to={moreTo}
              className="mt-3 inline-block rounded-full bg-ink px-4 py-2 text-xs font-bold text-ink-foreground"
            >
              Discover more
            </Link>
          )}
        </div>
        <div className="relative min-w-0">
          <div
            ref={rail}
            className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1"
          >
            {products.map((p) => (
              <div key={p.id} className="snap-start">
                <ProductCard p={p} />
              </div>
            ))}
          </div>
          <button
            aria-label="Scroll left"
            onClick={() => scroll(-1)}
            className="absolute -left-2 top-1/2 hidden h-10 w-8 -translate-y-1/2 place-items-center rounded bg-brand-gradient text-brand-foreground shadow-card md:grid"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden />
          </button>
          <button
            aria-label="Scroll right"
            onClick={() => scroll(1)}
            className="absolute -right-2 top-1/2 hidden h-10 w-8 -translate-y-1/2 place-items-center rounded bg-brand-gradient text-brand-foreground shadow-card md:grid"
          >
            <ChevronRight className="h-5 w-5" aria-hidden />
          </button>
        </div>
      </div>
    </section>
  );
}
