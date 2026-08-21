import { useEffect, useRef, useState } from "react";
import heroBanner from "@/assets/hero-banner.jpg";
import type { BannerConfig, BannerSlide } from "@/lib/site-config";
import { SmartLink } from "./SmartLink";

/**
 * Amazon-style hero.
 * Mobile: swipeable strip of rounded portrait banner cards (neighbours peek in).
 * Desktop: no hero banner; product grids begin at the top.
 */
export function Hero({ banner }: { banner: BannerConfig }) {
  if (!banner.visible) return null;

  const slides: BannerSlide[] =
    banner.slides.length > 0
      ? banner.slides
      : [{ id: "default", desktopImage: heroBanner, mobileImage: heroBanner, target: "same" }];

  return (
    <section className="relative">
      <MobileCarousel slides={slides} banner={banner} />
    </section>
  );
}

function slideHref(s: BannerSlide, banner: BannerConfig) {
  return s.href || banner.href || "/departments";
}

function MobileCarousel({ slides, banner }: { slides: BannerSlide[]; banner: BannerConfig }) {
  const [active, setActive] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (slides.length < 2) return;
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      const max = el.scrollWidth - el.clientWidth;
      if (max <= 0) return;
      const ratio = el.scrollLeft / max;
      const idx = Math.max(0, Math.min(slides.length - 1, Math.round(ratio * (slides.length - 1))));
      setActive(idx);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => el.removeEventListener("scroll", onScroll);
  }, [slides.length]);

  const multi = slides.length > 1;

  return (
    <div className="sm:hidden">
      {/* Single banner = edge-to-edge card. Multiple = neighbours peek in. */}
      <div
        ref={scrollRef}
        className={`no-scrollbar flex snap-x snap-mandatory overflow-x-auto pb-2 pt-2 ${
          multi ? "gap-2.5 px-[7%]" : "px-3"
        }`}
      >
        {slides.map((s, i) => (
          <SmartLink
            key={s.id}
            href={slideHref(s, banner)}
            target={s.target ?? banner.target}
            className={`shrink-0 snap-center overflow-hidden rounded-xl bg-surface shadow-card ${
              multi ? "w-[86%]" : "w-full"
            }`}
          >
            <img
              src={s.mobileImage ?? s.desktopImage ?? heroBanner}
              alt={s.alt ?? banner.heading}
              width={1080}
              height={1440}
              {...(i === 0
                ? { fetchPriority: "high" as const }
                : { loading: "lazy" as const })}
              decoding="async"
              className="aspect-[3/4] w-full object-cover"
            />
          </SmartLink>
        ))}
      </div>


      {slides.length > 1 && (
        <div className="flex justify-center gap-1.5 pb-2">
          {slides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              aria-label={`Show banner ${i + 1}`}
              onClick={() => {
                const el = scrollRef.current;
                if (!el) return;
                const max = el.scrollWidth - el.clientWidth;
                el.scrollTo({ left: (max / (slides.length - 1)) * i, behavior: "smooth" });
              }}
              className={`h-1.5 rounded-full transition-all ${
                i === active ? "w-6 bg-ink" : "w-1.5 bg-ink/40"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

