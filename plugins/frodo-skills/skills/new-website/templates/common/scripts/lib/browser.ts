import { type Browser, chromium } from "@playwright/test";

/** Playwright's Chromium, or the installed browser SITE_BROWSER_CHANNEL names (`chrome` or `msedge`). */
export async function launch(): Promise<Browser> {
  const channel = process.env.SITE_BROWSER_CHANNEL;
  try {
    return await chromium.launch(channel ? { channel } : {});
  } catch (error) {
    console.error("No browser: run `mise run e2e:browser`, or set SITE_BROWSER_CHANNEL to chrome or msedge in .env.");
    throw error;
  }
}
