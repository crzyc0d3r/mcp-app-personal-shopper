// `suggest-pairings`: a data-only tool (no view) the model calls after reading
// the cart from view state, e.g. when the user asks "what else would go with
// this?". It closes the loop: UI state -> model -> tool -> new cards via
// `search-products` with `ids`.
import { z } from "zod";
import { suggestPairings } from "../catalog.js";
import { formatCents } from "../cart.js";

export const suggestPairingsDefinition = {
  name: "suggest-pairings" as const,
  description: `\
Given the product ids currently in the user's cart (read them from the shop view state), return in-stock products that pair well with them.

To show the suggestions as cards, call search-products with their ids afterwards.`,
  inputSchema: {
    cartIds: z
      .array(z.string())
      .min(1)
      .describe("Product ids currently in the cart."),
  },
  annotations: {
    title: "Suggest pairings",
    readOnlyHint: true,
    destructiveHint: false,
    openWorldHint: false,
  },
};

export async function suggestPairingsHandler(input: { cartIds: string[] }) {
  const picks = suggestPairings(input.cartIds);
  const suggestions = picks.map((p) => ({
    id: p.id,
    title: p.title,
    price: formatCents(p.priceCents),
    why: p.summary,
  }));
  return {
    structuredContent: { suggestions },
    content: [
      {
        type: "text" as const,
        text: suggestions.length
          ? `Pairs well: ${suggestions.map((s) => `${s.title} (${s.id})`).join(", ")}`
          : "Nothing in stock pairs with this cart.",
      },
    ],
    isError: false,
  };
}
