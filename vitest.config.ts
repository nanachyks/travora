import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    // Vitest defaults to a per-test 5s timeout; the currency/score specs
    // are all synchronous, but bumping it keeps the suite from flaking
    // if someone adds a slower integration spec later.
    testTimeout: 10_000,
  },
});