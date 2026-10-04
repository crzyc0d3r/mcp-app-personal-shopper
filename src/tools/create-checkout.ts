// `create-checkout`: a plain tool with no view. The `shop` view calls it
// directly (useCallTool) when the user presses "Check out", so checkout never
// needs a round-trip through the model. The server re-prices the cart itself:
// the view's totals are a convenience, never the source of truth.
import { z } from "zod";
import {
  type Cart,
  formatCents,
  orderIdFor,
  priceCart,
  validateCheckout,
} from "../cart.js";

// Placeholder storefront; replace with your real payment/checkout URL.
const CHECKOUT_BASE_URL =
  process.env.CHECKOUT_BASE_URL ?? "https://shop.example.com/checkout";

export const createCheckoutDefinition = {
  name: "create-checkout" as const,
  description: `\
Create a checkout session for the given cart and return a payment link.

Normally triggered by the user from the product view. Only call it yourself if the user explicitly asks you to check out, using the cart contents from the view state.`,
  inputSchema: {
    items: z
      .array(
        z.object({
          id: z.string().describe("Product id"),
          qty: z.number().int().describe("Quantity"),
        }),
      )
      .describe("Cart lines to buy."),
  },
  annotations: {
    title: "Create checkout",
    readOnlyHint: false,
    destructiveHint: false,
    openWorldHint: false,
  },
};

export async function createCheckoutHandler(input: {
  items: { id: string; qty: number }[];
}) {
  const cart: Cart = {};
  for (const { id, qty } of input.items) cart[id] = (cart[id] ?? 0) + qty;

  const problems = validateCheckout(cart);
  if (problems.length) {
    return {
      structuredContent: { ok: false, problems },
      content: [
        {
          type: "text" as const,
          text: `Checkout blocked: ${problems.map((p) => `${p.id}: ${p.reason}`).join("; ")}`,
        },
      ],
      isError: true,
    };
  }

  const priced = priceCart(cart);
  const orderId = orderIdFor(cart);
  const checkoutUrl = `${CHECKOUT_BASE_URL}?order=${orderId}`;
  return {
    structuredContent: {
      ok: true,
      orderId,
      checkoutUrl,
      itemCount: priced.itemCount,
      subtotal: formatCents(priced.subtotalCents),
      shipping: formatCents(priced.shippingCents),
      tax: formatCents(priced.taxCents),
      total: formatCents(priced.totalCents),
    },
    content: [
      {
        type: "text" as const,
        text: `Checkout ${orderId} created for ${priced.itemCount} item(s), total ${formatCents(priced.totalCents)}.`,
      },
    ],
    isError: false,
  };
}
