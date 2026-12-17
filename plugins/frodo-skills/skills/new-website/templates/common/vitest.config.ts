/// <reference types="vitest/config" />
import { fileURLToPath } from "node:url";

import { getViteConfig } from "astro/config";

// Astro's own Vite set-up, so the tests can render `.astro` pages with the Container API.
export default getViteConfig(
  {
    test: {
      environment: "node",
      include: ["tests/unit/**/*.test.ts"],
      globalSetup: ["./tests/setup/content.ts"],
      // The layout reads the colours from tokens.css, which Vitest would otherwise empty.
      css: true,
      // `mise run coverage` (and CI): the site's own logic stays at 80% or more on every measure. The pages and
      // components are rendered by the tests too, and checked in a browser by `mise run test:e2e`.
      coverage: {
        provider: "v8",
        include: ["src/lib/**/*.ts", "src/strings/**/*.ts"],
        reporter: ["text-summary", "json-summary", "html"],
        reportsDirectory: "coverage",
        thresholds: { lines: 80, statements: 80, functions: 80, branches: 80 },
      },
    },
  },
  { root: fileURLToPath(new URL(".", import.meta.url)) },
);
