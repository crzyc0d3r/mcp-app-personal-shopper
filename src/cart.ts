// Cart pricing and checkout rules, shared by the server (authoritative) and the
// view (instant totals while the user clicks). Pure functions, no I/O.

import { getProduct } from "./catalog.js";

/** The cart as the view stores it: product id -> quantity. */
export type Cart = Record<string, number>;

export const FREE_SHIPPING_THRESHOLD_CENTS = 15000;
export const SHIPPING_CENTS = 895;
export const TAX_RATE = 0.08;
export const MAX_QTY_PER_ITEM = 5;

export type PricedLine = {
  id: string;
  title: string;
  qty: number;
  unitCents: number;
  lineCents: number;
};

export type PricedCart = {
  lines: PricedLine[];
  itemCount: number;
  subtotalCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
};

export function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

/** Drop unknown ids and non-positive quantities; clamp to MAX_QTY_PER_ITEM. */
export function normalizeCart(cart: Cart): Cart {
  const out: Cart = {};
  for (const [id, qty] of Object.entries(cart)) {
    const q = Math.min(Math.floor(qty), MAX_QTY_PER_ITEM);
    if (q > 0 && getProduct(id)) out[id] = q;
  }
  return out;
}

export function priceCart(cart: Cart): PricedCart {
  const lines: PricedLine[] = Object.entries(normalizeCart(cart)).map(
    ([id, qty]) => {
      const p = getProduct(id)!;
      return {
        id,
        title: p.title,
        qty,
        unitCents: p.priceCents,
        lineCents: p.priceCents * qty,
      };
    },
  );
  const subtotalCents = lines.reduce((s, l) => s + l.lineCents, 0);
  const itemCount = lines.reduce((s, l) => s + l.qty, 0);
  const shippingCents =
    itemCount === 0 || subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS
      ? 0
      : SHIPPING_CENTS;
  const taxCents = Math.round(subtotalCents * TAX_RATE);
  return {
    lines,
    itemCount,
    subtotalCents,
    shippingCents,
    taxCents,
    totalCents: subtotalCents + shippingCents + taxCents,
  };
}

/** One-line, model-friendly description of the cart. */
export function describeCart(cart: Cart): string {
  const priced = priceCart(cart);
  if (priced.itemCount === 0) return "Cart is empty";
  const items = priced.lines
    .map((l) => `${l.qty}x ${l.title} (${l.id})`)
    .join(", ");
  return `Cart: ${items}; total ${formatCents(priced.totalCents)}`;
}

export type CheckoutProblem = { id: string; reason: string };

/** Stock and validity checks run server-side before a checkout is created. */
export function validateCheckout(cart: Cart): CheckoutProblem[] {
  const problems: CheckoutProblem[] = [];
  for (const [id, qty] of Object.entries(cart)) {
    const p = getProduct(id);
    if (!p) problems.push({ id, reason: "unknown product" });
    else if (!Number.isInteger(qty) || qty <= 0)
      problems.push({ id, reason: "quantity must be a positive integer" });
    else if (qty > MAX_QTY_PER_ITEM)
      problems.push({ id, reason: `at most ${MAX_QTY_PER_ITEM} per item` });
    else if (qty > p.stock)
      problems.push({
        id,
        reason: p.stock === 0 ? "out of stock" : `only ${p.stock} left`,
      });
  }
  if (Object.keys(cart).length === 0)
    problems.push({ id: "*", reason: "cart is empty" });
  return problems;
}

/** Deterministic order id derived from the cart contents (FNV-1a). */
export function orderIdFor(cart: Cart): string {
  const key = Object.keys(cart)
    .sort()
    .map((id) => `${id}:${cart[id]}`)
    .join("|");
  let h = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `ORD-${h.toString(16).toUpperCase().padStart(8, "0")}`;
}
