// The `shop` view: rendered inline in the chat whenever the model calls
// `search-products`. It shows product cards plus a cart, and decides — piece by
// piece — what the model gets to see:
//
//   useViewState  -> the cart. Persisted by the host, readable by the model on
//                    the next turn ("what's in my cart?").
//   data-llm      -> a plain-language narration of what is on screen, so the
//                    user can say "this one" and the model knows which.
//   useState      -> UI-only details (which card is expanded). Invisible to the
//                    model and gone on remount, on purpose.
import "./shop.css";

import { useState } from "react";
import { useOpenExternal, useViewState } from "skybridge/web";
import {
  type Cart,
  describeCart,
  formatCents,
  MAX_QTY_PER_ITEM,
  priceCart,
} from "../cart.js";
import { useCallTool, useToolInfo } from "../helpers.js";

type ShopState = { cart: Cart };

export default function Shop() {
  const { input, isPending, output, responseMetadata } =
    useToolInfo<"search-products">();
  const [state, setState] = useViewState<ShopState>({ cart: {} });
  const [expanded, setExpanded] = useState<string | null>(null);
  const checkout = useCallTool("create-checkout");
  const openExternal = useOpenExternal();

  if (isPending || !output) {
    return (
      <div className="shop">
        <p className="muted">
          Searching{input?.query ? ` for “${input.query}”` : ""}…
        </p>
      </div>
    );
  }

  const cart = state.cart;
  const cards = responseMetadata?.cards ?? {};
  const priced = priceCart(cart);

  const setQty = (id: string, qty: number) =>
    setState((prev) => {
      const next = { ...prev.cart };
      if (qty <= 0) delete next[id];
      else next[id] = Math.min(qty, MAX_QTY_PER_ITEM);
      return { cart: next };
    });

  const onCheckout = () =>
    checkout.callTool({
      items: priced.lines.map((l) => ({ id: l.id, qty: l.qty })),
    });

  const result = checkout.data?.structuredContent;

  return (
    <div
      className="shop"
      data-llm={`Showing ${output.products.length} product card(s)`}
    >
      <div className="cards">
        {output.products.map((p) => {
          const card = cards[p.id];
          const qty = cart[p.id] ?? 0;
          const stock = card?.stock ?? 0;
          return (
            <article
              key={p.id}
              className="card"
              data-llm={`${p.title} (${p.id}), ${p.price}${p.inStock ? "" : ", out of stock"}${qty ? `, ${qty} in cart` : ""}`}
            >
              <button
                type="button"
                className="swatch"
                style={{ background: card?.color ?? "#ccc" }}
                onClick={() => setExpanded(expanded === p.id ? null : p.id)}
                aria-label={`Details for ${p.title}`}
              >
                <span aria-hidden>{card?.emoji ?? "📦"}</span>
              </button>
              <h3>{p.title}</h3>
              <div className="meta">
                <strong>{p.price}</strong>
                <span>★ {p.rating.toFixed(1)}</span>
              </div>
              {expanded === p.id && card && (
                <p className="desc">{card.description}</p>
              )}
              {stock === 0 ? (
                <span className="badge">Out of stock</span>
              ) : qty === 0 ? (
                <button
                  type="button"
                  className="primary"
                  onClick={() => setQty(p.id, 1)}
                >
                  Add to cart
                </button>
              ) : (
                <div className="stepper">
                  <button type="button" onClick={() => setQty(p.id, qty - 1)}>
                    −
                  </button>
                  <span>{qty}</span>
                  <button
                    type="button"
                    disabled={qty >= Math.min(stock, MAX_QTY_PER_ITEM)}
                    onClick={() => setQty(p.id, qty + 1)}
                  >
                    +
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>

      <aside className="cart" data-llm={describeCart(cart)}>
        <h4>Cart ({priced.itemCount})</h4>
        {priced.lines.length === 0 ? (
          <p className="muted">Your cart is empty.</p>
        ) : (
          <>
            <ul>
              {priced.lines.map((l) => (
                <li key={l.id}>
                  <span>
                    {l.qty}× {l.title}
                  </span>
                  <span>{formatCents(l.lineCents)}</span>
                </li>
              ))}
            </ul>
            <dl>
              <dt>Subtotal</dt>
              <dd>{formatCents(priced.subtotalCents)}</dd>
              <dt>Shipping</dt>
              <dd>
                {priced.shippingCents
                  ? formatCents(priced.shippingCents)
                  : "Free"}
              </dd>
              <dt>Tax</dt>
              <dd>{formatCents(priced.taxCents)}</dd>
              <dt className="total">Total</dt>
              <dd className="total">{formatCents(priced.totalCents)}</dd>
            </dl>
            {result?.ok && result.checkoutUrl ? (
              <button
                type="button"
                className="primary"
                onClick={() => openExternal(result.checkoutUrl as string)}
              >
                Pay {result.total} ({result.orderId})
              </button>
            ) : (
              <button
                type="button"
                className="primary"
                disabled={checkout.isPending}
                onClick={onCheckout}
              >
                {checkout.isPending ? "Creating checkout…" : "Check out"}
              </button>
            )}
            {result && !result.ok && (
              <p className="error">
                {(result.problems ?? [])
                  .map((pr) => `${pr.id}: ${pr.reason}`)
                  .join("; ")}
              </p>
            )}
          </>
        )}
      </aside>
    </div>
  );
}
