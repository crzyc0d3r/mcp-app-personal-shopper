import { defineConfig } from "vitest/config";

// Tests exercise the server and the pure catalog/cart logic only, so they run
// without the Skybridge Vite plugin (no view bundling needed).
export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
  },
});
