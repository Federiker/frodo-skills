// Makes the icons and the social cards in public/ from the site's own sources: public/favicon.svg for the icons;
// scripts/card.html, the colours, the fonts and the strings for the cards (one per language). Run it when any of them
// changes, and commit what it makes.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { FONTS } from "../src/fonts";
import { readSchemes } from "../src/lib/tokens";
import { LOCALE_CODES, translator } from "../src/strings";
import { launch } from "./lib/browser";
import { serveFolder } from "./lib/server";

const root = join(import.meta.dir, "..");
const read = (path: string) => readFileSync(join(root, path), "utf8");
const work = join(root, "tmp", "icons");
mkdirSync(work, { recursive: true });
mkdirSync(join(root, "public", "social"), { recursive: true });

const favicon = read("public/favicon.svg");
const tokens = read("src/styles/tokens.css");
const mark = read("src/art/mark.svg").replace(/<!--[\s\S]*?-->/g, "");
const family = (role: string) => (FONTS.some((font) => font.role === role) ? `var(--font-${role})` : "var(--font-body)");
// The fonts' own stylesheets, from the packages, and the variables that name them.
const fonts = read("src/styles/fonts.css").replaceAll('@import "@', '@import "/node_modules/@');
const asText = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

const server = serveFolder(root, 0);
const browser = await launch();

for (const [file, size] of [
  ["favicon-32.png", 32],
  ["apple-touch-icon.png", 180],
  ["icon-192.png", 192],
  ["icon-512.png", 512],
] as const) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>${favicon}`);
  await page.screenshot({ path: join(root, "public", file), omitBackground: file !== "apple-touch-icon.png" });
  await page.close();
}

for (const locale of LOCALE_CODES) {
  const t = translator(locale);
  const values: Record<string, string> = {
    fonts,
    tokens,
    shape: read("src/styles/shape.css"),
    // A site with both schemes has its light one on the card.
    scheme: readSchemes(tokens)[0] ?? "light",
    lang: locale,
    bodyFont: family("body"),
    displayFont: family("display"),
    mark,
    siteName: asText(t("common.siteName")),
    tagline: asText(t("common.tagline")),
  };
  const html = read("scripts/card.html").replace(/\{\{(\w+)\}\}/g, (whole, key: string) => values[key] ?? whole);
  writeFileSync(join(work, `${locale}.html`), html.replace(/\/\*.*?\*\//g, ""));
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto(new URL(`tmp/icons/${locale}.html`, server.url).href);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(root, "public", "social", `${locale}.png`) });
  await page.close();
}

await browser.close();
await server.stop(true);
rmSync(work, { recursive: true, force: true });
console.log(`public/: favicon-32.png, apple-touch-icon.png, icon-192.png, icon-512.png and ${LOCALE_CODES.length} social card(s)`);
