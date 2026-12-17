import { defineConfig } from "@playwright/test";

@@if tauri
// The interface in a browser, from the app's Vite server: the native commands are not there, so
// these tests cover what the interface does on its own (the native side has its Rust tests).
const url = "http://127.0.0.1:1420";
const command = "bun run --filter %%scope%%/app dev";
@@end
@@if web
const url = "http://127.0.0.1:5173";
const command = "bun run --filter %%scope%%/web dev";
@@end
@@if site !tauri !web
// The website, from its Astro dev server.
const url = "http://127.0.0.1:4321";
const command = "bun run --filter %%scope%%/site dev";
@@end

export default defineConfig({
  testDir: "./specs",
  use: { baseURL: url, headless: true },
  webServer: { command, url, reuseExistingServer: !process.env.CI, timeout: 30_000 },
});
