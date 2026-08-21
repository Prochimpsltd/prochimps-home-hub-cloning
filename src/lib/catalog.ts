/* Homepage merchandising + navigation.
   Every handle below is a real collection handle in the ProChimps Shopify store.
   Titles, images and product counts are always fetched live — no static copies. */

export type HomeGroup = {
  /** Card heading shown on the homepage. */
  title: string;
  /** Text of the "see all" link at the bottom of the card. */
  link: string;
  /** Collection the "see all" link points to. */
  handle: string;
  layout: "quad" | "single";
  /** Collection handles rendered as tiles (labels/images come from Shopify). */
  tiles: string[];
};

export const homeGroups: HomeGroup[] = [
  {
    title: "Keep cool this summer",
    link: "Shop air conditioning & fans",
    handle: "air-conditioner-fans-1",
    layout: "quad",
    tiles: ["air-conditioners", "fans", "heaters", "gas-heaters"],
  },
  {
    title: "Laundry day, sorted",
    link: "Shop laundry",
    handle: "washing-machines",
    layout: "single",
    tiles: ["washing-machines"],
  },
  {
    title: "Cooling & food storage",
    link: "See all white goods",
    handle: "white-goods",
    layout: "quad",
    tiles: ["refrigerators", "chest-freezers", "dishwashers", "free-standing-appliances"],
  },
  {
    title: "Furniture for every room",
    link: "Shop furniture",
    handle: "furniture",
    layout: "quad",
    tiles: ["office-chairs", "shelves", "gaming-chairs", "sofa"],
  },
  {
    title: "Top categories in kitchen",
    link: "Explore all kitchen",
    handle: "kitchen-and-home-appliances",
    layout: "quad",
    tiles: ["microwaves-electric-ovens", "air-fryers", "coffee-machines", "electric-kettles"],
  },
  {
    title: "Plug in with electronics",
    link: "Shop electronics",
    handle: "televisions-speakers-sound-system",
    layout: "quad",
    tiles: ["televisions-malta", "sound-systems", "headphones-smart-wearables", "vacuum-cleaners"],
  },
  {
    title: "Set up your home office",
    link: "Shop office & gaming",
    handle: "gaming-chairs-desks",
    layout: "quad",
    tiles: ["gaming-chairs-desks", "printers", "laptops", "gaming-keyboards"],
  },
  {
    title: "Just landed at ProChimps",
    link: "Shop new arrivals",
    handle: "new-arrivals",
    layout: "single",
    tiles: ["new-arrivals"],
  },
];

/** Every collection handle the homepage needs resolved from Shopify. */
export const homeHandles = Array.from(
  new Set(homeGroups.flatMap((g) => [g.handle, ...g.tiles])),
);

/** Handles for the round "shop by category" strip, in display order. */
export const quickHandles = [
  "air-conditioners",
  "fans",
  "washing-machines",
  "tumble-dryer",
  "refrigerators",
  "chest-freezers",
  "dishwashers",
  "cookers",
  "microwaves-electric-ovens",
  "air-fryers",
  "coffee-machines",
  "electric-kettles",
  "vacuum-cleaners",
  "televisions-malta",
  "sound-systems",
  "headphones-smart-wearables",
  "office-chairs",
  "gaming-chairs-desks",
  "shelves",
  "new-arrivals",
];

export type NavItem = { label: string; to: string };

export const navItems: NavItem[] = [
  { label: "All Departments", to: "/departments" },
  { label: "Today's Deals", to: "/deals" },
  { label: "Air Conditioning", to: "/c/air-conditioners" },
  { label: "Kitchen Appliances", to: "/c/kitchen-and-home-appliances" },
  { label: "Laundry", to: "/c/washing-machines" },
  { label: "TV & Audio", to: "/c/televisions-speakers-sound-system" },
  { label: "Furniture", to: "/c/furniture" },
  { label: "Gaming", to: "/c/gaming-chairs-desks" },
  { label: "New Arrivals", to: "/c/new-arrivals" },
  { label: "Wishlist", to: "/wishlist" },
];
