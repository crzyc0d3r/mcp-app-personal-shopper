// In-memory product catalog for an outdoor-gear shop.
//
// This is the app's data seam: everything else (tools, view, tests) goes
// through `searchCatalog`, `getProduct` and `suggestPairings`. Point those three
// functions at a real store API and the rest of the app does not change.

export const CATEGORIES = ["footwear", "jackets", "packs", "camp"] as const;
export type Category = (typeof CATEGORIES)[number];

export type Product = {
  id: string;
  title: string;
  category: Category;
  /** Price in cents, to keep arithmetic exact. */
  priceCents: number;
  rating: number; // 0-5
  stock: number;
  /** Short, factual one-liner the model may quote. */
  summary: string;
  /** Longer copy shown only in the view. */
  description: string;
  color: string; // swatch hex, used by the view instead of a remote image
  emoji: string; // stand-in product image (no external image host needed)
  tags: string[];
  /** Product ids that go well with this one ("complete the look"). */
  pairsWith: string[];
};

export const CATALOG: readonly Product[] = [
  {
    id: "fw-trail-01",
    title: "Ridgeline Trail Runner",
    category: "footwear",
    priceCents: 12900,
    rating: 4.6,
    stock: 14,
    summary: "Lightweight trail-running shoe with a 4 mm drop and lugged sole.",
    description:
      "Breathable mesh upper, rock plate under the forefoot and a sticky rubber outsole for wet rock. Runs true to size.",
    color: "#e4572e",
    emoji: "👟",
    tags: ["running", "lightweight", "summer"],
    pairsWith: ["pk-vest-01", "jk-wind-01"],
  },
  {
    id: "fw-hike-01",
    title: "Summit GTX Hiking Boot",
    category: "footwear",
    priceCents: 21900,
    rating: 4.8,
    stock: 6,
    summary: "Waterproof mid-cut leather hiking boot for multi-day trips.",
    description:
      "Full-grain leather with a waterproof membrane, stiff midsole for loaded packs, and a lace-lock hook for a secure heel.",
    color: "#7a4e2d",
    emoji: "🥾",
    tags: ["waterproof", "backpacking", "winter"],
    pairsWith: ["pk-day-01", "jk-shell-01"],
  },
  {
    id: "fw-camp-01",
    title: "Basecamp Slip-On",
    category: "footwear",
    priceCents: 5900,
    rating: 4.2,
    stock: 0,
    summary: "Packable insulated camp shoe for evenings at the tent.",
    description:
      "Synthetic insulation, collapsible heel and a light rubber sole. Packs flat into its own stuff sack.",
    color: "#3d5a80",
    emoji: "🩴",
    tags: ["camp", "packable"],
    pairsWith: ["cp-tent-01"],
  },
  {
    id: "jk-shell-01",
    title: "Stormfront 3L Shell",
    category: "jackets",
    priceCents: 34900,
    rating: 4.7,
    stock: 9,
    summary: "Three-layer waterproof-breathable shell with pit zips.",
    description:
      "Helmet-compatible hood, two-way front zip, and pit zips for venting on climbs. 20k/20k membrane.",
    color: "#2a9d8f",
    emoji: "🧥",
    tags: ["waterproof", "winter", "alpine"],
    pairsWith: ["jk-fleece-01", "fw-hike-01"],
  },
  {
    id: "jk-fleece-01",
    title: "Grid Fleece Midlayer",
    category: "jackets",
    priceCents: 8900,
    rating: 4.5,
    stock: 22,
    summary: "Grid-back fleece that breathes under a shell.",
    description:
      "Grid fleece traps warmth while moving moisture, thumb loops and a half zip. Layers cleanly under any shell.",
    color: "#f4a261",
    emoji: "🧶",
    tags: ["layering", "winter"],
    pairsWith: ["jk-shell-01"],
  },
  {
    id: "jk-wind-01",
    title: "Featherweight Wind Shirt",
    category: "jackets",
    priceCents: 9900,
    rating: 4.3,
    stock: 11,
    summary: "70 g wind shell that packs into its chest pocket.",
    description:
      "DWR-treated ripstop that blocks wind on exposed ridges and stuffs into its own pocket.",
    color: "#a8dadc",
    emoji: "🌬️",
    tags: ["running", "lightweight", "summer"],
    pairsWith: ["fw-trail-01"],
  },
  {
    id: "pk-day-01",
    title: "Crestline 28L Daypack",
    category: "packs",
    priceCents: 13900,
    rating: 4.6,
    stock: 8,
    summary: "28-liter daypack with a ventilated back panel and hip belt.",
    description:
      "Suspended mesh back panel, hydration sleeve, and trekking-pole loops. Fits a day of layers and lunch.",
    color: "#264653",
    emoji: "🎒",
    tags: ["hiking", "day-trip"],
    pairsWith: ["fw-hike-01", "jk-shell-01"],
  },
  {
    id: "pk-vest-01",
    title: "Flow 8L Running Vest",
    category: "packs",
    priceCents: 11900,
    rating: 4.4,
    stock: 5,
    summary: "8-liter running vest with two soft flasks included.",
    description:
      "Bounce-free fit with front flask pockets, a rear stash for a wind shirt, and a whistle on the sternum strap.",
    color: "#e9c46a",
    emoji: "🏃",
    tags: ["running", "lightweight"],
    pairsWith: ["fw-trail-01", "jk-wind-01"],
  },
  {
    id: "cp-tent-01",
    title: "Halo 2P Backpacking Tent",
    category: "camp",
    priceCents: 39900,
    rating: 4.7,
    stock: 3,
    summary: "Two-person freestanding tent, 1.6 kg trail weight.",
    description:
      "Two doors, two vestibules, and a single-hub pole set that pitches in under five minutes.",
    color: "#588157",
    emoji: "⛺",
    tags: ["backpacking", "camp"],
    pairsWith: ["cp-bag-01", "cp-stove-01"],
  },
  {
    id: "cp-bag-01",
    title: "Ember -5°C Down Sleeping Bag",
    category: "camp",
    priceCents: 29900,
    rating: 4.5,
    stock: 4,
    summary: "800-fill down mummy bag rated to -5°C.",
    description:
      "Responsibly sourced 800-fill down, draft collar and a full-length two-way zip.",
    color: "#6d597a",
    emoji: "🛌",
    tags: ["backpacking", "camp", "winter"],
    pairsWith: ["cp-tent-01"],
  },
  {
    id: "cp-stove-01",
    title: "Pocket Canister Stove",
    category: "camp",
    priceCents: 4900,
    rating: 4.4,
    stock: 30,
    summary: "73 g canister stove that boils a liter in about 3.5 minutes.",
    description:
      "Folding pot supports, piezo-free for reliability, and a hard case that doubles as a measuring cup.",
    color: "#bc4749",
    emoji: "🔥",
    tags: ["camp", "lightweight"],
    pairsWith: ["cp-tent-01"],
  },
];

const BY_ID = new Map(CATALOG.map((p) => [p.id, p]));

export function getProduct(id: string): Product | undefined {
  return BY_ID.get(id);
}

export type SearchFilters = {
  query?: string;
  category?: Category;
  maxPriceCents?: number;
  inStockOnly?: boolean;
};

/**
 * Keyword + filter search. Every whitespace-separated query term must match the
 * title, summary, category or a tag (case-insensitive). Results are ordered by
 * rating, then price.
 */
export function searchCatalog(filters: SearchFilters = {}): Product[] {
  const terms = (filters.query ?? "")
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  return CATALOG.filter((p) => {
    if (filters.category && p.category !== filters.category) return false;
    if (
      filters.maxPriceCents !== undefined &&
      p.priceCents > filters.maxPriceCents
    )
      return false;
    if (filters.inStockOnly && p.stock <= 0) return false;
    const haystack = [p.title, p.summary, p.category, ...p.tags]
      .join(" ")
      .toLowerCase();
    return terms.every((t) => haystack.includes(t));
  }).sort((a, b) => b.rating - a.rating || a.priceCents - b.priceCents);
}

/**
 * Products that pair with what is already in the cart, excluding the cart's own
 * items and anything out of stock. Ranked by how many cart items point at them.
 */
export function suggestPairings(cartIds: string[], limit = 3): Product[] {
  const inCart = new Set(cartIds);
  const score = new Map<string, number>();
  for (const id of cartIds) {
    for (const other of getProduct(id)?.pairsWith ?? []) {
      if (!inCart.has(other)) score.set(other, (score.get(other) ?? 0) + 1);
    }
  }
  return [...score.entries()]
    .map(([id, s]) => ({ product: getProduct(id), s }))
    .filter(
      (x): x is { product: Product; s: number } =>
        !!x.product && x.product.stock > 0,
    )
    .sort((a, b) => b.s - a.s || b.product.rating - a.product.rating)
    .slice(0, limit)
    .map((x) => x.product);
}
