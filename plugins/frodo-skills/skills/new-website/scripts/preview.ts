// Makes a preview of the looks offered to the owner, before any site exists: one HTML file that needs nothing else, each
// direction a page of its own with the real fonts, colours, words and drawings, over the same styles the site will have.
//
//   bun preview.ts <preview.json> [--out=tmp/preview] [--shots] [--open] [--serve[=4323]]
//
// `--shots` also takes pictures of every direction (light and dark, and a phone's) with the Edge, Chrome or Chromium
// installed here, for looking at before showing; `--open` opens the preview in the default browser; `--serve` keeps it
// on http://127.0.0.1:4323 until stopped (run again without it, the preview is remade and a reload shows it). The input
// is described in ../design.md ("The preview"). Fonts are looked up as fonts.ts does (so their licences are checked)
// and kept in <out>/fonts/. Nothing is sent anywhere, and the preview asks no other host for anything.
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

import { type FontChoice, fontVariables } from "./font-choice";
import { lookUp } from "./fonts";
import { makePalette, type PaletteInput, problems, tokensCss } from "./palette";

const HEROES = ["centred", "split", "poster", "editorial"] as const;
const LETTERS = "ABCDEF";

/** What a direction shows; every one of these may be given once for all, and again in a direction that differs. */
interface Words {
  nav?: string[];
  /** The main button's words. */
  action?: string;
  title?: string;
  lead?: string;
  /** Files, from the input's folder: SVG drawings, and the HTML of the sections under the hero. */
  art?: string;
  mark?: string;
  sections?: string;
}

interface Direction extends Words {
  id: string;
  name: string;
  /** The idea in a sentence or two, in the owner's language. */
  idea: string;
  palette: PaletteInput;
  fonts: Partial<Record<FontChoice["role"], string>>;
  hero?: (typeof HEROES)[number];
  /** shape.css's variables that this direction sets, as `{ "--radius": "0" }`. */
  shape?: Record<string, string>;
  /** A CSS file: the beginning of this direction's identity.css. */
  css?: string;
}

interface Input extends Words {
  /** The language the owner and Claude use: the preview's own labels. */
  language?: "en" | "it";
  /** The site's language, as `it`. */
  locale: string;
  site: string;
  /** The script the fonts are shown in; `latin` by default. */
  subset?: string;
  directions: Direction[];
}

const LABELS = {
  en: {
    title: "Looks for {site}",
    all: "All together",
    light: "Light",
    dark: "Dark",
    wide: "Wide",
    phone: "Phone",
    palette: "Colours",
    fonts: "Fonts",
    note: "A draft to choose a direction by: the links lead nowhere, and the words and drawings are not final.",
    reply: "Say which one in the conversation (a letter, or what to mix and change).",
    frame: "Preview of {name}",
  },
  it: {
    title: "Proposte per {site}",
    all: "Tutte insieme",
    light: "Chiaro",
    dark: "Scuro",
    wide: "Schermo largo",
    phone: "Telefono",
    palette: "Colori",
    fonts: "Caratteri",
    note: "Una bozza per scegliere la direzione: i link non portano da nessuna parte, testi e disegni non sono definitivi.",
    reply: "Scrivi nella conversazione quale preferisci (una lettera, oppure cosa unire e cosa cambiare).",
    frame: "Anteprima di {name}",
  },
};

const args = process.argv.slice(2);
const file = args.find((arg) => !arg.startsWith("--"));
if (!file) fail("Usage: bun preview.ts <preview.json> [--out=tmp/preview] [--shots] [--open] [--serve[=4323]]");
const inputFile = resolve(file);
const input = JSON.parse(readFileSync(inputFile, "utf8")) as Input;
const out = resolve(args.find((arg) => arg.startsWith("--out="))?.slice(6) ?? "tmp/preview");
const styles = resolve(import.meta.dir, "..", "templates", "common", "src", "styles");
const labels = LABELS[input.language ?? "en"];
if (!labels) fail(`language is "${input.language}": en or it.`);
for (const key of ["locale", "site"] as const) if (!input[key]) fail(`${key} is missing.`);
if (!input.directions?.length) fail("directions is empty.");
if (input.directions.length > LETTERS.length) fail(`At most ${LETTERS.length} directions at a time.`);

mkdirSync(join(out, "fonts"), { recursive: true });
const pages: { letter: string; direction: Direction; fonts: FontChoice[]; html: string; mode: string }[] = [];
for (const [index, direction] of input.directions.entries()) {
  const letter = LETTERS[index] as string;
  const where = `${letter} (${direction.name ?? "no name"})`;
  for (const key of ["id", "name", "idea", "palette", "fonts"] as const) if (!direction[key]) fail(`${where}: ${key} is missing.`);
  if (!/^[a-z0-9-]+$/.test(direction.id)) fail(`${where}: id must be letters, digits and hyphens.`);
  if (input.directions.some((other) => other !== direction && other.id === direction.id)) fail(`Two directions are "${direction.id}".`);
  if (!direction.fonts.body) fail(`${where}: fonts.body is missing.`);
  if (direction.hero && !HEROES.includes(direction.hero)) fail(`${where}: hero is one of ${HEROES.join(", ")}.`);

  const fonts: FontChoice[] = [];
  for (const role of ["display", "body", "mono"] as const) {
    const id = direction.fonts[role];
    if (id) fonts.push(await lookUp(role, id, { subset: input.subset ?? "latin" }));
  }
  const mode = direction.palette.mode ?? "both";
  const weak = problems(makePalette(direction.palette), direction.palette.mode);
  console.log(`${where}: ${weak.length > 0 ? `too faint:\n  ${weak.join("\n  ")}` : "every text pair passes"}`);
  pages.push({ letter, direction, fonts, mode, html: await page(direction, fonts, where) });
}

for (const { direction, html } of pages) writeFileSync(join(out, `${direction.id}.html`), html);
const index = join(out, "index.html");
writeFileSync(index, overview());
console.log(`\n${index} (${Math.round(statSync(index).size / 1024)} KB)\n${pathToFileURL(index).href}`);
if (args.includes("--shots")) shots();
if (args.includes("--open")) open(index);
const port = args.find((arg) => /^--serve(=d+)?$/.test(arg));
if (port) serve(Number(port.split("=")[1] ?? 4323));

/** A direction as a page: the header, the hero and the sections, as the site's own components write them. */
async function page(direction: Direction, fonts: FontChoice[], where: string): Promise<string> {
  const words = { ...input, ...direction };
  for (const key of ["title", "lead", "sections"] as const) if (!words[key]) fail(`${where}: ${key} is missing.`);
  const mark = words.mark ? asset(words.mark, where) : "";
  const art = words.art ? asset(words.art, where) : "";
  const sections = asset(words.sections ?? "", where);
  const css = direction.css ? asset(direction.css, where) : "";
  const shape = Object.entries(direction.shape ?? {}).map(([name, value]) => `  ${name}: ${value};`);
  const nav = (words.nav ?? []).map((item) => `<li><a href="#">${text(item)}</a></li>`).join("");
  const button = (classes: string) => (words.action ? `<a class="button button-primary ${classes}" href="#">${text(words.action)}</a>` : "");
  const brand = `<a class="brand" href="#">${mark ? `<span class="brand-mark" aria-hidden="true">${mark}</span>` : ""}<span>${text(input.site)}</span></a>`;
  const structure = ["base", "layout", "components", "prose"].map((name) => `@layer ${name} {\n${style(name)}}`);
  return `<!doctype html>
<html lang="${text(input.locale)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${text(input.site)}: ${text(direction.name)}</title>
<style>
${await fontFaces(fonts)}
:root {
${fontVariables(fonts).join("\n")}
}
${quietly(() => tokensCss(direction.palette))}
${style("shape")}
${shape.length > 0 ? `:root {\n${shape.join("\n")}\n}` : ""}
.brand-mark svg { display: block; width: 36px; height: 36px; }
${structure.join("\n")}
${css}
</style>
</head>
<body>
<header class="site-header">${brand}
<div class="nav-wide"><nav><ul>${nav}</ul></nav>${button("")}</div>
<details class="nav-narrow"><summary>Menu</summary><nav><ul>${nav}</ul>${button("")}</nav></details>
</header>
<main id="content">
<section class="hero hero-${direction.hero ?? "split"}"><div class="hero-inner">
<div class="hero-words"><h1>${text(words.title ?? "")}</h1><div class="hero-text"><p class="lead">${text(words.lead ?? "")}</p>${words.action ? `<div class="actions">${button("button-large")}</div>` : ""}</div></div>
${art ? `<div class="hero-art">${art}</div>` : ""}
</div></section>
${sections}
</main>
<footer class="site-footer"><ul>${nav}</ul><p class="muted">${text(input.site)}</p></footer>
<script>
  const theme = (name) => { if (name === "light" || name === "dark") document.documentElement.dataset.theme = name; };
  theme(location.hash.slice(1));
  addEventListener("message", (event) => theme(event.data && event.data.theme));
  addEventListener("click", (event) => { if (event.target.closest("a")) event.preventDefault(); });
</script>
</body>
</html>
`;
}

/** A file the input names, refused if it would run something or fetch from another host. */
function asset(path: string, where: string): string {
  const source = resolve(dirname(inputFile), path);
  if (!existsSync(source)) fail(`${where}: there is no ${source}.`);
  const content = readFileSync(source, "utf8").replace(/<!--[\s\S]*?-->|<\?xml[^>]*\?>/g, "");
  if (/<script|\son\w+\s*=|@import/i.test(content)) fail(`${where}: ${path} has a script or an import.`);
  if (/https?:\/\/(?!www\.w3\.org\/)/i.test(content)) fail(`${where}: ${path} names another host.`);
  return content;
}

function style(name: string): string {
  const content = readFileSync(join(styles, `${name}.css`), "utf8");
  if (content.includes("@@")) fail(`templates/common/src/styles/${name}.css has conditions: the preview cannot read it.`);
  return content;
}

/** The packages' own @font-face rules for the subset, the files inside them. */
async function fontFaces(fonts: FontChoice[]): Promise<string> {
  const faces: string[] = [];
  for (const font of fonts) {
    const files = `https://cdn.jsdelivr.net/npm/${font.package}@${font.version.replace("^", "")}`;
    for (const sheet of font.stylesheets) {
      const css = (await download(`${files}/${sheet}`)).toString("utf8");
      for (const face of css.match(/@font-face\s*\{[^}]*\}/g) ?? []) {
        const name = /url\(\.\/files\/([^)]+\.woff2)\)/.exec(face)?.[1];
        if (!name?.includes(`-${input.subset ?? "latin"}-`) || (!input.subset && name.includes("-latin-ext-"))) continue;
        const data = (await download(`${files}/files/${name}`)).toString("base64");
        faces.push(face.replace(/src:[^;]+;/, `src: url(data:font/woff2;base64,${data}) format("woff2");`));
      }
    }
  }
  return faces.join("\n");
}

async function download(url: string): Promise<Buffer> {
  const kept = join(out, "fonts", url.replace(/^https:\/\/[^/]+\/npm\//, "").replace(/[^\w.-]+/g, "_"));
  if (existsSync(kept)) return readFileSync(kept);
  const response = await fetch(url);
  if (!response.ok) fail(`${url}: ${response.status}.`);
  const content = Buffer.from(await response.arrayBuffer());
  writeFileSync(kept, content);
  return content;
}

/** The directions side by side or one at a time, in each scheme, wide or as on a phone. */
function overview(): string {
  const title = labels.title.replace("{site}", input.site);
  const data = pages.map(({ letter, direction, html, mode }) => ({ letter, name: direction.name, html, mode }));
  const tab = (view: string, words: string) => `<button type="button" data-view="${view}">${text(words)}</button>`;
  const about = pages.map(({ letter, direction, fonts, mode }) => {
    const palettes = makePalette(direction.palette);
    const row = (scheme: "light" | "dark") =>
      (["background", "surface-raised", "text", "muted", "accent", "second", "accent-soft", "band"] as const)
        .map((token) => `<li><span class="swatch" data-colour="${palettes[scheme][token]}"></span><code>${palettes[scheme][token]}</code></li>`)
        .join("");
    const schemes = (mode === "both" ? ["light", "dark"] : [mode]) as ("light" | "dark")[];
    return `<section class="about" data-letter="${letter}">
<div class="stage"></div>
<h2>${letter}. ${text(direction.name)}</h2>
<p>${text(direction.idea)}</p>
<p><strong>${labels.fonts}</strong>: ${fonts.map((font) => `${text(font.family.replace(/ Variable$/, ""))} (${font.licence})`).join(", ")}</p>
${schemes.map((scheme) => `<p class="scheme"><strong>${labels.palette}</strong>, ${labels[scheme].toLowerCase()}</p><ul class="swatches">${row(scheme)}</ul>`).join("\n")}
</section>`;
  });
  return `<!doctype html>
<html lang="${input.language ?? "en"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${text(title)}</title>
<style>
  :root { color-scheme: light dark; --ground: light-dark(#ececec, #1b1b1b); --ink: light-dark(#1a1a1a, #f0f0f0); --edge: light-dark(#b5b5b5, #555); --raised: light-dark(#fff, #2a2a2a); }
  * { box-sizing: border-box; }
  body { margin: 0; font: 15px/1.5 system-ui, sans-serif; background: var(--ground); color: var(--ink); }
  header { position: sticky; top: 0; z-index: 2; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 24px; padding: 10px 16px; background: var(--raised); border-bottom: 1px solid var(--edge); }
  h1 { font-size: 16px; margin: 0; }
  .group { display: flex; flex-wrap: wrap; }
  button { font: inherit; padding: 5px 12px; border: 1px solid var(--edge); margin-left: -1px; background: none; color: inherit; cursor: pointer; }
  button[aria-pressed="true"] { background: var(--ink); color: var(--ground); border-color: var(--ink); }
  :focus-visible { outline: 3px solid light-dark(#1554c0, #9cc2ff); outline-offset: 2px; }
  .note { margin: 0; padding: 12px 16px 0; max-width: 75ch; }
  main { display: grid; grid-template-columns: repeat(var(--columns, 1), minmax(0, 1fr)); gap: 24px 16px; padding: 16px; }
  .about[hidden] { display: none; }
  .stage { position: relative; overflow: hidden; border: 1px solid var(--edge); background: var(--raised); margin: 0 auto; }
  iframe { border: 0; display: block; transform-origin: 0 0; }
  h2 { font-size: 18px; margin: 12px 0 4px; }
  .about p { margin: 0 0 6px; max-width: 75ch; }
  .swatches { list-style: none; display: flex; flex-wrap: wrap; gap: 6px 14px; padding: 0; margin: 0 0 10px; font-size: 13px; }
  .swatches li { display: flex; align-items: center; gap: 6px; }
  .swatch { width: 26px; height: 26px; border: 1px solid var(--edge); }
</style>
</head>
<body>
<header>
<h1>${text(title)}</h1>
<div class="group">${pages.length > 1 ? tab("all", labels.all) : ""}${pages.map(({ letter, direction }) => tab(letter, `${letter}. ${direction.name}`)).join("")}</div>
<div class="group"><button type="button" data-theme="light">${labels.light}</button><button type="button" data-theme="dark">${labels.dark}</button></div>
<div class="group"><button type="button" data-device="wide">${labels.wide}</button><button type="button" data-device="phone">${labels.phone}</button></div>
</header>
<p class="note">${text(labels.note)} ${text(labels.reply)}</p>
<main>
${about.join("\n")}
</main>
<script type="application/json" id="pages">${JSON.stringify(data).replaceAll("<", "\\u003c")}</script>
<script>
  const pages = JSON.parse(document.getElementById("pages").textContent);
  const state = { view: pages.length > 1 ? "all" : pages[0].letter, theme: "light", device: "wide" };
  const frames = new Map();
  for (const swatch of document.querySelectorAll(".swatch")) swatch.style.background = swatch.dataset.colour;
  for (const each of pages) {
    const frame = document.createElement("iframe");
    frame.title = ${JSON.stringify(labels.frame).replaceAll("<", "\\u003c")}.replace("{name}", each.name);
    frame.sandbox = "allow-scripts";
    frame.srcdoc = each.html;
    frame.addEventListener("load", () => tell(frame));
    document.querySelector('[data-letter="' + each.letter + '"] .stage').append(frame);
    frames.set(each.letter, frame);
  }
  function tell(frame) { frame.contentWindow.postMessage({ theme: state.theme }, "*"); }
  function lay() {
    const phone = state.device === "phone";
    const one = state.view !== "all";
    const columns = one ? 1 : phone ? Math.min(pages.length, Math.max(1, Math.floor(innerWidth / 320))) : innerWidth < 800 ? 1 : 2;
    document.querySelector("main").style.setProperty("--columns", columns);
    for (const each of pages) {
      const section = document.querySelector('[data-letter="' + each.letter + '"]');
      section.hidden = one && state.view !== each.letter;
      if (section.hidden) continue;
      const frame = frames.get(each.letter);
      const stage = section.querySelector(".stage");
      const room = section.clientWidth - 2;
      const width = phone ? 390 : Math.max(1280, one ? room : 0);
      const scale = Math.min(1, room / width);
      const height = phone ? 844 : one ? Math.max(700, (innerHeight - 150) / scale) : 1500;
      frame.style.width = width + "px";
      frame.style.height = height + "px";
      frame.style.transform = "scale(" + scale + ")";
      stage.style.width = width * scale + 2 + "px";
      stage.style.height = height * scale + 2 + "px";
      tell(frame);
    }
    for (const button of document.querySelectorAll("button")) {
      const [key, value] = Object.entries(button.dataset)[0];
      button.setAttribute("aria-pressed", String(state[key] === value));
    }
  }
  addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    Object.assign(state, button.dataset);
    lay();
  });
  addEventListener("resize", lay);
  lay();
</script>
</body>
</html>
`;
}

/** Pictures of every direction, with a browser installed here. */
function shots(): void {
  const programs = [
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    ...["google-chrome", "chromium", "chromium-browser", "microsoft-edge"].map((name) => Bun.which(name) ?? ""),
  ];
  const program = programs.find((path) => path && existsSync(path));
  if (!program) {
    console.error("No pictures: no Edge, Chrome or Chromium was found. Look at the preview in a browser instead.");
    process.exitCode = 1;
    return;
  }
  // A browser's window has a least width, so the phone's page is shown in a frame.
  const phone = join(out, "phone.html");
  const profile = join(out, "browser");
  for (const { direction, mode } of pages) {
    const schemes = mode === "both" ? ["light", "dark"] : [mode];
    for (const scheme of schemes) take(`${direction.id}.html`, scheme, `${direction.id}-${scheme}-wide.png`, "1440,2400");
    writeFileSync(phone, `<body style="margin:0"><iframe src="${direction.id}.html#${schemes[0]}" style="border:0;width:390px;height:1800px"></iframe>`);
    take("phone.html", "", `${direction.id}-${schemes[0]}-phone.png`, "500,1800");
  }
  rmSync(phone);
  try {
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  } catch {
    console.log(`${profile} is still in use and may be removed later.`);
  }

  function take(name: string, hash: string, picture: string, size: string): void {
    const address = `${pathToFileURL(join(out, name)).href}${hash ? `#${hash}` : ""}`;
    const destination = join(out, picture);
    const run = Bun.spawnSync(
      [program as string, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run", `--user-data-dir=${profile}`, `--window-size=${size}`, "--virtual-time-budget=4000", `--screenshot=${destination}`, address],
      { stdout: "ignore", stderr: "ignore", timeout: 60_000 },
    );
    if (run.exitCode !== 0 || !existsSync(destination)) fail(`The browser made no picture of ${address}.`);
    console.log(destination);
  }
}

/** Only this computer sees it, and only the preview itself. */
function serve(port: number): void {
  Bun.serve({
    hostname: "127.0.0.1",
    port,
    fetch: (request) =>
      new URL(request.url).pathname === "/"
        ? new Response(Bun.file(index), { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } })
        : new Response("Not found", { status: 404 }),
  });
  console.log(`http://127.0.0.1:${port}/`);
}

function open(path: string): void {
  const command = process.platform === "win32" ? ["cmd", "/c", "start", "", path] : [process.platform === "darwin" ? "open" : "xdg-open", path];
  Bun.spawn(command, { stdout: "ignore", stderr: "ignore" }).unref();
}

/** tokensCss warns of faint pairs itself; they are already listed above, by direction. */
function quietly<T>(make: () => T): T {
  const warn = console.warn;
  console.warn = () => undefined;
  try {
    return make();
  } finally {
    console.warn = warn;
  }
}

function text(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}
