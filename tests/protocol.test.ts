// Drives the real MCP server in-process with an MCP client, the way a host
// would. Shows the difference between an MCP *App* tool (has a UI resource)
// and a plain tool, and checks that view-only data stays out of the model's
// structured output.
import { Client, InMemoryTransport } from "@modelcontextprotocol/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { app } from "../src/server.js";

let client: Client;
let close: () => Promise<void>;

beforeAll(async () => {
  const instance = await app.createServerInstance();
  client = new Client({ name: "test-host", version: "1.0.0" });
  const [clientTransport, serverTransport] =
    InMemoryTransport.createLinkedPair();
  await instance.connect(serverTransport);
  await client.connect(clientTransport);
  close = async () => {
    await client.close();
    await instance.close();
  };
});

afterAll(async () => close?.());

describe("MCP App surface", () => {
  it("only search-products advertises a UI resource", async () => {
    const { tools } = await client.listTools();
    const byName = Object.fromEntries(tools.map((t) => [t.name, t]));
    expect(Object.keys(byName).sort()).toEqual([
      "create-checkout",
      "search-products",
      "suggest-pairings",
    ]);
    const uiOf = (name: string) => {
      const meta = (byName[name]._meta ?? {}) as Record<string, unknown>;
      const ui = meta.ui as { resourceUri?: string } | undefined;
      return ui?.resourceUri ?? (meta["openai/outputTemplate"] as string | undefined);
    };
    expect(uiOf("search-products")).toMatch(/^ui:\/\//);
    expect(uiOf("create-checkout")).toBeUndefined();
    expect(uiOf("suggest-pairings")).toBeUndefined();
  });

  it("splits model-facing data from view-only data", async () => {
    const res = (await client.callTool({
      name: "search-products",
      arguments: { query: "running" },
    })) as unknown as {
      structuredContent: { products: { id: string }[] };
      _meta: { cards: Record<string, { description: string }> };
    };
    const ids = res.structuredContent.products.map((p) => p.id);
    expect(ids).toContain("fw-trail-01");
    // Long-form copy is only in _meta (view), never in structuredContent (model).
    expect(JSON.stringify(res.structuredContent)).not.toContain("rock plate");
    expect(res._meta.cards["fw-trail-01"].description).toContain("rock plate");
  });

  it("creates a checkout from cart lines and blocks invalid carts", async () => {
    const ok = (await client.callTool({
      name: "create-checkout",
      arguments: { items: [{ id: "fw-trail-01", qty: 1 }, { id: "pk-vest-01", qty: 1 }] },
    })) as unknown as { structuredContent: { ok: boolean; orderId: string; total: string } };
    expect(ok.structuredContent.ok).toBe(true);
    expect(ok.structuredContent.orderId).toMatch(/^ORD-[0-9A-F]{8}$/);
    expect(ok.structuredContent.total).toBe("$267.84");

    const bad = (await client.callTool({
      name: "create-checkout",
      arguments: { items: [{ id: "fw-camp-01", qty: 1 }] },
    })) as unknown as { isError?: boolean };
    expect(bad.isError).toBe(true);
  });

  it("suggests pairings from cart ids", async () => {
    const res = (await client.callTool({
      name: "suggest-pairings",
      arguments: { cartIds: ["fw-hike-01"] },
    })) as unknown as { structuredContent: { suggestions: { id: string }[] } };
    expect(res.structuredContent.suggestions.map((s) => s.id)).toEqual(
      expect.arrayContaining(["pk-day-01", "jk-shell-01"]),
    );
  });
});
