import { defineConfig } from "@playwright/test";

// The built site (dist/), served by scripts/serve.ts. SITE_BROWSER_CHANNEL (`chrome` or `msedge`, in .env) uses an
// installed browser instead of Playwright's own.
const url = "http://127.0.0.1:4322";
const channel = process.env.SITE_BROWSER_CHANNEL;

export default defineConfig({
  testDir: "./tests/e2e",
  outputDir: "./tmp/test-results",
  fullyParallel: true,
  reporter: [["line"]],
  use: { baseURL: url, ...(channel ? { channel } : {}) },
  webServer: { command: "bun scripts/serve.ts", url, reuseExistingServer: !process.env.CI, timeout: 30_000 },
});
