import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { homeGroups, navItems, quickHandles } from "./catalog";

/* =========================================================================
   Editable site configuration.
   Stored as a single JSONB row (site_config.key = 'home') so a page load is
   ONE tiny request — no joins, no waterfalls. Public read via RLS, writes
   restricted to the super-admin email.
   ========================================================================= */

export const SITE_CONFIG_KEY = "home";

export type LinkTarget = "same" | "new";

export type HomeTile = {
  /** Shopify collection handle (source of live title + image). */
  handle: string;
  /** Optional overrides set from the admin panel. */
  title?: string | undefined;
  image?: string | undefined;
  href?: string | undefined;
  target?: LinkTarget | undefined;
};

export type HomeCard = {
  id: string;
  title: string;
  linkLabel: string;
  /** Collection the "see all" link points at (when href is empty). */
  handle: string;
  href?: string | undefined;
  target: LinkTarget;
  layout: "quad" | "single";
  visible: boolean;
  tiles: HomeTile[];
};

/** One banner in the hero carousel. Mobile art is portrait, desktop is wide. */
export type BannerSlide = {
  id: string;
  /** 2400 × 520 recommended. */
  desktopImage?: string | undefined;
  /** 1080 × 1440 (portrait 3:4) recommended. */
  mobileImage?: string | undefined;
  alt?: string | undefined;
  href?: string | undefined;
  target?: LinkTarget | undefined;
};

export type BannerConfig = {
  visible: boolean;
  eyebrow: string;
  heading: string;
  subheading: string;
  ctaLabel: string;
  href: string;
  target: LinkTarget;
  /** Legacy single-image fields, kept as a fallback for old saved config. */
  desktopImage?: string | undefined;
  mobileImage?: string | undefined;
  /** The carousel shown on the home page. */
  slides: BannerSlide[];
};

export type QuickConfig = {
  /** Explicit display order of collection handles. */
  order: string[];
  /** Handles hidden from the "Shop by category" strip. */
  hidden: string[];
};

export type MenuItem = {
  id: string;
  label: string;
  /** Internal path or full URL. */
  href: string;
  target: LinkTarget;
  visible: boolean;
  children: MenuItem[];
};

/** A "Shop by room" entry in the footer — label plus the collection it opens. */
export type RoomLink = { id: string; label: string; handle: string };

/** Collections wired to the editorial pages (Deals, Clearance, rooms). */
export type PagesConfig = {
  /** Collection powering /deals. Empty = every product, discounted first. */
  dealsHandle: string;
  /** Collection powering /clearance. Empty = biggest markdowns store-wide. */
  clearanceHandle: string;
  rooms: RoomLink[];
};

export type SiteConfig = {
  banner: BannerConfig;
  cards: HomeCard[];
  quick: QuickConfig;
  menu: MenuItem[];
  pages: PagesConfig;
};

export const BANNER_SIZES = {
  desktop: { width: 2400, height: 520, label: "2400 × 520 px (desktop, wide 4.6:1)" },
  mobile: { width: 1080, height: 1440, label: "1080 × 1440 px (mobile, portrait 3:4)" },
} as const;


const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

export const DEFAULT_CONFIG: SiteConfig = {
  banner: {
    visible: true,
    eyebrow: "ProChimps®",
    heading: "Appliances & furniture, delivered across Malta",
    subheading: "Air conditioning, laundry, refrigeration, kitchen, TV & audio, office and more.",
    ctaLabel: "Shop all departments",
    href: "/departments",
    target: "same",
    slides: [],
  },
  cards: homeGroups.map((g) => ({
    id: slug(g.title),
    title: g.title,
    linkLabel: g.link,
    handle: g.handle,
    target: "same" as LinkTarget,
    layout: g.layout,
    visible: true,
    tiles: g.tiles.map((h) => ({ handle: h })),
  })),
  quick: { order: [...quickHandles], hidden: [] },
  menu: navItems.map((n) => ({
    id: slug(n.label),
    label: n.label,
    href: n.to,
    target: "same" as LinkTarget,
    visible: true,
    children: [],
  })),
  pages: {
    dealsHandle: "",
    clearanceHandle: "",
    rooms: [
      { id: "kitchen", label: "Kitchen", handle: "kitchen-and-home-appliances" },
      { id: "living-room", label: "Living room", handle: "televisions-speakers-sound-system" },
      { id: "bedroom", label: "Bedroom", handle: "furniture" },
      { id: "home-office", label: "Home office", handle: "gaming-chairs-desks" },
      { id: "outdoor", label: "Outdoor", handle: "air-conditioner-fans-1" },
    ],
  },
};


/* --------------------------------- merge --------------------------------- */

function mergeMenu(raw: unknown): MenuItem[] {
  if (!Array.isArray(raw)) return DEFAULT_CONFIG.menu;
  return raw
    .filter((i): i is Record<string, unknown> => !!i && typeof i === "object")
    .map((i, index) => ({
      id: String(i['id'] ?? `item-${index}`),
      label: String(i['label'] ?? ""),
      href: String(i['href'] ?? "/"),
      target: (i['target'] === "new" ? "new" : "same") as LinkTarget,
      visible: i['visible'] !== false,
      children: Array.isArray(i['children']) ? mergeMenu(i['children']) : [],
    }))
    .filter((i) => i.label.length > 0);
}

function mergeSlides(banner: Partial<BannerConfig>): BannerSlide[] {
  const raw = Array.isArray(banner.slides) ? banner.slides : [];
  const slides = raw
    .filter((s): s is BannerSlide => !!s && typeof s === "object")
    .map((s, i) => ({
      id: String(s.id ?? `slide-${i}`),
      desktopImage: s.desktopImage,
      mobileImage: s.mobileImage,
      alt: s.alt,
      href: s.href,
      target: s.target === "new" ? ("new" as LinkTarget) : ("same" as LinkTarget),
    }))
    .filter((s) => !!(s.desktopImage || s.mobileImage));
  if (slides.length > 0) return slides;
  // Fall back to the older single-image banner so nothing disappears.
  if (banner.desktopImage || banner.mobileImage) {
    return [
      {
        id: "legacy",
        desktopImage: banner.desktopImage,
        mobileImage: banner.mobileImage,
        href: banner.href,
        target: banner.target ?? "same",
      },
    ];
  }
  return [];
}

/** Tolerant merge so older/partial saved config never breaks the site. */
export function normalizeConfig(raw: unknown): SiteConfig {
  const v = (raw ?? {}) as Partial<SiteConfig>;
  const banner = { ...DEFAULT_CONFIG.banner, ...(v.banner ?? {}) };
  return {
    banner: { ...banner, slides: mergeSlides(banner) },
    cards: Array.isArray(v.cards) && v.cards.length > 0
      ? v.cards.map((c, i) => ({
          ...DEFAULT_CONFIG.cards[i % DEFAULT_CONFIG.cards.length]!,
          ...c,
          tiles: Array.isArray(c.tiles) ? c.tiles.filter((t) => !!t?.handle) : [],
        }))
      : DEFAULT_CONFIG.cards,
    quick: {
      order: Array.isArray(v.quick?.order) && v.quick.order.length > 0
        ? v.quick.order
        : DEFAULT_CONFIG.quick.order,
      hidden: Array.isArray(v.quick?.hidden) ? v.quick.hidden : [],
    },
    menu: mergeMenu(v.menu),
    pages: {
      dealsHandle: typeof v.pages?.dealsHandle === "string" ? v.pages.dealsHandle : "",
      clearanceHandle:
        typeof v.pages?.clearanceHandle === "string" ? v.pages.clearanceHandle : "",
      rooms:
        Array.isArray(v.pages?.rooms) && v.pages.rooms.length > 0
          ? v.pages.rooms
              .filter((r): r is RoomLink => !!r && typeof r === "object")
              .map((r, i) => ({
                id: String(r.id ?? `room-${i}`),
                label: String(r.label ?? ""),
                handle: String(r.handle ?? ""),
              }))
              .filter((r) => r.label.length > 0)
          : DEFAULT_CONFIG.pages.rooms,
    },
  };
}


/* --------------------------------- fetch --------------------------------- */

export async function fetchSiteConfig(): Promise<SiteConfig> {
  const { data, error } = await supabase
    .from("site_config")
    .select("value")
    .eq("key", SITE_CONFIG_KEY)
    .maybeSingle();

  // Never let a config hiccup take the storefront down.
  if (error) {
    console.error("site_config read failed", error.message);
    return DEFAULT_CONFIG;
  }
  return normalizeConfig((data as { value?: unknown } | null)?.value);
}

export const siteConfigQuery = () =>
  queryOptions({
    queryKey: ["site-config"],
    queryFn: fetchSiteConfig,
    staleTime: 60 * 1000,
    gcTime: 30 * 60 * 1000,
    placeholderData: DEFAULT_CONFIG,
  });

/** Handles the home page needs resolved from Shopify, for one batched call. */
export function configHandles(config: SiteConfig): string[] {
  const visibleCards = config.cards.filter((c) => c.visible);
  const quick = config.quick.order.filter((h) => !config.quick.hidden.includes(h));
  return Array.from(
    new Set([
      ...visibleCards.flatMap((c) => [c.handle, ...c.tiles.map((t) => t.handle)]),
      ...quick,
    ]).values(),
  ).filter(Boolean);
}
