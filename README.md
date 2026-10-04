# mcp-app-personal-shopper

A small, complete **MCP App**: an outdoor-gear "personal shopper" whose product
cards, cart and checkout button render *inside* the AI chat (ChatGPT, Claude, or
any host that supports MCP Apps), while the model still knows what the user
clicked.

Built with [Skybridge](https://github.com/alpic-ai/skybridge), an open-source
framework that turns React components into MCP App views, on top of the
[MCP Apps extension](https://github.com/modelcontextprotocol/ext-apps) to the
Model Context Protocol.

## What it does and why

A plain **MCP server** returns data, and the model turns that data into text. That
works, but your product ends up as a paragraph, sometimes wrong, with none of
the experience you designed.

An **MCP App** returns data *plus an interactive UI*. A tool declares a view (an
HTML resource served as `ui://…` with MIME type `text/html;profile=mcp-app`), and
the host mounts that view in the conversation when the model calls the tool.

That creates a three-way information problem this project is built to show:

| Actor | Sees | Blind to |
| --- | --- | --- |
| **Model** | tool inputs, `structuredContent`, view state, `data-llm` narration | the rendered UI, clicks |
| **User** | the rendered view | the raw tool output |
| **View** | `structuredContent` + view-only `_meta` | the conversation |

The app answers "who sees what" explicitly:

* **`search-products`** has a view. Its response is split by audience:
  compact grounding (`id`, title, price, rating, stock) goes in
  `structuredContent` for the model, and long descriptions, colors and stock
  counts go in `_meta` for the view only.
* **The cart lives in the view** (`useViewState`). The host persists it across
  remounts and hands it to the model on the next turn, so "what's in my cart?"
  is answered from real state, not a guess.
* **`data-llm` narration** describes what is on screen ("Ridgeline Trail Runner
  (fw-trail-01), $129.00, 2 in cart"), so the user can say "this one" and the
  model can resolve it.
* **`create-checkout`** has no view. The UI calls it directly from the "Check out"
  button, so checkout never makes a round trip through the model. The server
  re-prices and stock-checks the cart; the view's totals are only a convenience.
* **`suggest-pairings`** is a data-only tool the *model* calls after reading the
  cart from view state ("what else would go with this?"), then shows the
  suggestions as new cards via `search-products` with `ids`.

UI-only details (which card is expanded) stay in plain React `useState`, out of
the model's context on purpose.

## Architecture

```mermaid
flowchart LR
    U([User]) -- chats --> M[Model]
    U -- clicks --> V

    subgraph Host["AI host (ChatGPT, Claude, …)"]
        M
        V["shop view<br/>(React, sandboxed iframe)"]
        S[("view state<br/>cart + data-llm")]
    end

    subgraph Server["MCP server (Skybridge)"]
        SP["search-products<br/>(has view)"]
        SG[suggest-pairings]
        CO[create-checkout]
        CAT[("catalog.ts<br/>cart.ts")]
    end

    M -- tool call --> SP
    SP -- "structuredContent (model + view)" --> M
    SP -- "_meta (view only) + ui:// resource" --> V
    V -- "useViewState / data-llm" --> S
    S -- read on next turn --> M
    M -- cart ids --> SG
    V -- "useCallTool (Check out)" --> CO
    SP & SG & CO --> CAT
```

### A full conversation

```mermaid
sequenceDiagram
    actor U as User
    participant M as Model
    participant V as shop view
    participant S as View state
    participant T as MCP server

    U->>M: I need gear for trail running
    M->>T: search-products(query="running")
    T-->>M: structuredContent (ids, prices, stock)
    T-->>V: mount with structuredContent + _meta
    U->>V: Add to cart: Ridgeline Trail Runner
    V->>S: cart = {fw-trail-01: 1}
    U->>M: What's in my cart? What else would go with it?
    M->>S: read cart
    M->>T: suggest-pairings(cartIds=[fw-trail-01])
    T-->>M: pk-vest-01, jk-wind-01
    M->>T: search-products(ids=[pk-vest-01, jk-wind-01])
    T-->>V: new cards
    U->>V: Check out
    V->>T: create-checkout(items)
    T-->>V: orderId, total, checkoutUrl
```

## Code map

```
mcp-app-personal-shopper/
├── src/
│   ├── index.ts                 Entry point: starts the Skybridge HTTP server (/mcp).
│   ├── server.ts                Declares the app: name, model instructions, and
│   │                            registers the three tools. Exports AppType.
│   ├── helpers.ts               Generates type-safe useToolInfo / useCallTool hooks
│   │                            from AppType, so the view is checked against the server.
│   ├── catalog.ts               Data seam: in-memory catalog, searchCatalog(),
│   │                            getProduct(), suggestPairings(). Swap for a real store API.
│   ├── cart.ts                  Pure cart rules shared by server and view: pricing,
│   │                            shipping/tax, model-facing cart description,
│   │                            checkout validation, deterministic order ids.
│   ├── tools/
│   │   ├── search-products.ts   The MCP App tool: filters the catalog, splits the
│   │   │                        response into structuredContent (model) and _meta
│   │   │                        (view), and binds the `shop` view.
│   │   ├── suggest-pairings.ts  Data-only tool the model calls with cart ids read
│   │   │                        from view state.
│   │   └── create-checkout.ts   Data-only tool the view calls from its button;
│   │                            re-validates stock and re-prices server-side.
│   └── views/
│       ├── shop.tsx             The view: product cards, quantity steppers, cart,
│       │                        checkout. Cart in useViewState, narration in
│       │                        data-llm, UI-only state in useState.
│       └── shop.css             Self-contained styles with light/dark support
│                                (no external hosts, so no CSP entries needed).
├── tests/
│   ├── catalog.test.ts          Unit tests for search, pairings, pricing, checkout rules.
│   └── protocol.test.ts         Connects a real MCP client in-process: checks that
│                                only search-products advertises a ui:// resource,
│                                that view-only copy never reaches structuredContent,
│                                and the checkout and pairing tools end to end.
├── vite.config.ts               Skybridge + React Vite plugins (bundles the views).
├── vitest.config.ts             Test runner config (node environment, tests/ only).
├── tsconfig.json                App type-check config (extends skybridge/tsconfig).
├── tsconfig.tests.json          Type-check config that also covers tests/.
└── package.json                 Scripts: dev, build, start, test, typecheck.
```

How the pieces fit: `server.ts` wires the `tools/*` definitions to their
handlers. `search-products.ts` names the `shop` component, which the Skybridge
Vite plugin finds in `src/views/shop.tsx`, bundles, and serves as the `ui://`
resource. The view reads its tool's output through `helpers.ts`, writes the cart
to view state, and calls `create-checkout` directly. `catalog.ts` and `cart.ts`
hold all the business logic and are imported by both sides, so the totals in the
UI and on the server always agree.

## Run it

Requires Node.js 22.23+ (Node 24 recommended).

```bash
npm install --legacy-peer-deps   # skips Skybridge's optional nodemon peer
npm test                         # 14 unit + in-process MCP protocol tests
npm run typecheck
npm run dev                      # http://localhost:3000/mcp, plus the Skybridge devtools
```

`npm run dev` opens the Skybridge devtools, a local emulator where you can call
`search-products`, click through the cards, and watch the view state and
`data-llm` output the model would receive. No API keys are needed.

To try it in a real host, expose the server over HTTPS (for example
`npx skybridge dev --tunnel`) and add the `/mcp` URL as a connector/app in
ChatGPT developer mode or Claude. Then try:

* "Show me waterproof gear for a winter hike."
* "Add the boots" (resolved through `data-llm`), then "what's in my cart?"
* "What else would go with this?"

For production: `npm run build && npm start`.

### Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `CHECKOUT_BASE_URL` | `https://shop.example.com/checkout` | Where the "Pay" button links; replace with your real checkout. |
| `SKYBRIDGE_TELEMETRY_DISABLED` | unset | Set to `1` to turn off the Skybridge CLI's anonymous telemetry. |

## Adapting it

* **Real catalog:** reimplement the three exported functions in `src/catalog.ts`
  against your store API; tools and view stay unchanged.
* **Real checkout:** replace the body of `createCheckoutHandler` with a call to
  your payment provider and return its hosted checkout URL.
* **Images:** if you switch the emoji swatches to remote product photos, add the
  image host to the view's `csp.resourceDomains` in `search-products.ts`.

## References

* Skybridge: https://github.com/alpic-ai/skybridge (framework, devtools, and the
  `ecom` template this project's structure follows)
* MCP Apps extension spec and SDK: https://github.com/modelcontextprotocol/ext-apps
* Model Context Protocol: https://modelcontextprotocol.io
