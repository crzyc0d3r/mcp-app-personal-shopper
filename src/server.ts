// MCP App entry point: one Skybridge server exposing three tools.
//   search-products   (has a view)  -> mounts the `shop` UI in the chat
//   create-checkout   (no view)     -> called by the UI's "Check out" button
//   suggest-pairings  (no view)     -> called by the model after reading cart state
import { Skybridge } from "skybridge/server";
import {
  createCheckoutDefinition,
  createCheckoutHandler,
} from "./tools/create-checkout.js";
import {
  searchProductsDefinition,
  searchProductsHandler,
} from "./tools/search-products.js";
import {
  suggestPairingsDefinition,
  suggestPairingsHandler,
} from "./tools/suggest-pairings.js";

export const app = new Skybridge({
  name: "personal-shopper",
  version: "0.1.0",
  instructions: `\
You are a personal shopper for an outdoor-gear store.

1. BROWSE: call search-products to show products as cards. Let the cards carry titles and prices; you add the advice.
2. CART: the user adds and removes items in the view. Read the cart from the view state on each turn; it is the only source of truth for "what's in my cart?".
3. SUGGEST: when asked what else they need, call suggest-pairings with the cart ids, then search-products with the returned ids to show them.
4. CHECKOUT: the user checks out from the view. Only call create-checkout yourself if they explicitly ask you to.`,
  handler: (server) =>
    server
      .registerTool(searchProductsDefinition, searchProductsHandler)
      .registerTool(suggestPairingsDefinition, suggestPairingsHandler)
      .registerTool(createCheckoutDefinition, createCheckoutHandler),
});

export type AppType = typeof app;
