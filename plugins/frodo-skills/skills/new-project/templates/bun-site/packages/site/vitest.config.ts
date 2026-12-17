import { defineConfig } from "vitest/config";

// The React components' tests; the pages are checked by `astro check` and built by `astro build`.
export default defineConfig({
  test: {
    environment: "happy-dom",
    setupFiles: ["./tests/setup.ts"],
    restoreMocks: true,
  },
});
