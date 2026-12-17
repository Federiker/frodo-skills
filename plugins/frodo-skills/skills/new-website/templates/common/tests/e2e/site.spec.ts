import { readdirSync } from "node:fs";
import { relative } from "node:path";

import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Every built page, in the schemes and at the widths visitors have: nothing axe objects to (WCAG 2.2 A and AA), no
// sideways scroll, and no error in the console (a blocked resource among them).
const paths = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name === "index.html")
  .map((entry) => `/${relative("dist", entry.parentPath).replaceAll("\\", "/")}/`.replace("//", "/"));

test("the site is built", () => {
  expect(paths).toContain("/");
});

for (const colorScheme of ["light", "dark"] as const) {
  for (const [device, viewport] of [
    ["wide", { width: 1440, height: 900 }],
    ["phone", { width: 360, height: 740 }],
  ] as const) {
    for (const path of paths) {
      test(`${path} (${colorScheme}, ${device})`, async ({ browser }) => {
        const context = await browser.newContext({ colorScheme, viewport, reducedMotion: "reduce" });
        const page = await context.newPage();
        const errors: string[] = [];
        page.on("console", (message) => {
          if (message.type() === "error") errors.push(message.text());
        });
        page.on("pageerror", (error) => errors.push(error.message));
@@if analytics
        // The visit is not counted: the counter's host is answered here, with nothing.
        await page.route(/^https:/, (route) => route.fulfill({ contentType: "text/javascript", body: "" }));
@@end
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);

        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow, "the page is wider than the window").toBeLessThanOrEqual(0);

        if (device === "phone") {
          const menu = page.locator(".nav-narrow summary");
          await menu.click();
          await expect(page.locator(".nav-narrow nav")).toBeVisible();
        }
        const { violations } = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
          .analyze();
        expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.html).join(" | ")}`)).toEqual([]);
        expect(errors).toEqual([]);
        await context.close();
      });
    }
  }
}
