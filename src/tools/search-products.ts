// `search-products`: the tool that makes this an MCP *App* rather than a plain
// MCP server. Besides data, it declares a `view` — the `shop` React component
// that the host mounts inline in the conversation when the model calls it.
//
// The response is split by audience:
//   structuredContent -> the model AND the view (compact grounding data)
//   _meta             -> the view only (presentational copy the model never sees)
//   content           -> plain-text fallback for hosts without MCP Apps support
import { z } from "zod";
import { CATEGORIES, getProduct, searchCatalog } from "../catalog.js";
import { formatCents } from "../cart.js";

const MAX_RESULTS = 6;

export const searchProductsDefinition = {
  name: "search-products" as const,
  description: `\
Search the outdoor-gear catalog and show the results to the user as interactive product cards with an "Add to cart" button and a live cart.

Call this whenever the user wants to browse, compare or buy gear. The cards already show title, price, rating and stock, so do not repeat them in text: add advice tied to the user's need instead.

The user edits the cart inside the view. Its current contents reach you as view state on the next turn, so answer "what's in my cart?" from that state; never guess.`,
  inputSchema: {
    query: z
      .string()
      .optional()
      .describe("Keywords, e.g. 'waterproof' or 'running vest'. Omit to browse."),
    category: z
      .enum(CATEGORIES)
      .optional()
      .describe("Restrict to one category."),
    maxPrice: z
      .number()
      .positive()
      .optional()
      .describe("Maximum unit price in US dollars."),
    ids: z
      .array(z.string())
      .max(MAX_RESULTS)
      .optional()
      .describe(
        "Show exactly these product ids (e.g. from suggest-pairings), ignoring the other filters.",
      ),
  },
  annotations: {
    title: "Search products",
    readOnlyHint: true,
    destructiveHint: false,
    openWorldHint: false,
  },
  _meta: {
    "openai/toolInvocation/invoking": "Searching the catalog",
    "openai/toolInvocation/invoked": "Products ready",
  },
  view: {
    component: "shop" as const,
    description: "Product cards with add-to-cart and a live cart.",
  },
};

type SearchInput = {
  query?: string;
  category?: (typeof CATEGORIES)[number];
  maxPrice?: number;
  ids?: string[];
};

export async function searchProductsHandler(input: SearchInput) {
  const found = input.ids?.length
    ? input.ids.map(getProduct).filter((p) => p !== undefined)
    : searchCatalog({
        query: input.query,
        category: input.category,
        maxPriceCents:
          input.maxPrice === undefined
            ? undefined
            : Math.round(input.maxPrice * 100),
      });
  const products = found.slice(0, MAX_RESULTS);

  // Model-facing grounding: just enough to reference and compare items.
  const grounding = products.map((p) => ({
    id: p.id,
    title: p.title,
    category: p.category,
    price: formatCents(p.priceCents),
    rating: p.rating,
    inStock: p.stock > 0,
    summary: p.summary,
  }));

  // View-only presentation data, keyed by id.
  const cards = Object.fromEntries(
    products.map((p) => [
      p.id,
      {
        description: p.description,
        color: p.color,
        emoji: p.emoji,
        stock: p.stock,
        priceCents: p.priceCents,
        tags: p.tags,
      },
    ]),
  );

  const text = products.length
    ? `Showing ${products.length} product(s): ${products.map((p) => `${p.title} (${p.id})`).join(", ")}.`
    : "No products matched. Suggest broadening the search.";

  return {
    structuredContent: { products: grounding, totalMatches: found.length },
    content: [{ type: "text" as const, text }],
    _meta: { cards },
    isError: false,
  };
}
