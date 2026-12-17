// Pictures of the built pages (dist/), for looking at: every page in each scheme, at a wide window and a phone's, whole
// from top to foot, in tmp/screenshots/. `--page=/about/` takes one page only, `--top` just the first screenful.
import { readdirSync, rmSync } from "node:fs";
import { join, relative } from "node:path";

import { launch } from "./lib/browser";
import { serveFolder } from "./lib/server";

const root = join(import.meta.dir, "..");
const dist = join(root, "dist");
const out = join(root, "tmp", "screenshots");
const only = process.argv.find((arg) => arg.startsWith("--page="))?.slice(7);
const fullPage = !process.argv.includes("--top");

const paths = readdirSync(dist, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name === "index.html")
  .map((entry) => `/${relative(dist, entry.parentPath).replaceAll("\\", "/")}/`.replace("//", "/"))
  .filter((path) => !only || path === only);
if (paths.length === 0) {
  console.error(only ? `There is no page ${only} in dist/.` : "Nothing is built yet: run `mise run build` first.");
  process.exit(1);
}

rmSync(out, { recursive: true, force: true });
const server = serveFolder(dist, 0);
const browser = await launch();
for (const path of paths) {
  const name = path === "/" ? "home" : path.slice(1, -1).replaceAll("/", "-");
  for (const colorScheme of ["light", "dark"] as const) {
    for (const [device, viewport] of [
      ["wide", { width: 1440, height: 900 }],
      ["phone", { width: 390, height: 844 }],
    ] as const) {
      const page = await browser.newPage({ colorScheme, viewport, reducedMotion: "reduce" });
@@if analytics
      // The visit is not counted: the counter's host is answered here, with nothing.
      await page.route(/^https:/, (route) => route.fulfill({ contentType: "text/javascript", body: "" }));
@@end
      await page.goto(new URL(path, server.url).href);
      await page.evaluate(async () => {
        // Lazy pictures load before the whole page is taken.
        for (const image of document.images) image.loading = "eager";
        await Promise.all([...document.images].map((image) => image.decode().catch(() => undefined)));
        await document.fonts.ready;
      });
      await page.screenshot({ path: join(out, `${name}-${colorScheme}-${device}.png`), fullPage });
      await page.close();
    }
  }
}
await browser.close();
await server.stop(true);
console.log(`${paths.length * 4} pictures in tmp/screenshots`);
