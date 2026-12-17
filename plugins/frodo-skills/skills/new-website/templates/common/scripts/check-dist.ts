// Checks the built pages (dist/): every link, anchor and file they name within the site exists; each page has a
// language, a title of its own, a description, a canonical address and one first-level heading; pictures have alternative texts; and
// no scaffold text is left (`--allow-scaffold` lets it be, for a site just made). Nothing is fetched.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const dist = join(import.meta.dir, "..", "dist");
const allowScaffold = process.argv.includes("--allow-scaffold");

interface Page {
  file: string;
  address: string;
  ids: Set<string>;
  links: string[];
  lang: string;
  title: string;
  description: string;
  canonical: string;
  noindex: boolean;
  h1: number;
  withoutAlt: number;
}

if (!existsSync(dist)) {
  console.error("Nothing is built yet: run `mise run build` first.");
  process.exit(1);
}
const problems: string[] = [];
const files = readdirSync(dist, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith(".html"))
  .map((entry) => join(entry.parentPath, entry.name));
const pages = new Map<string, Page>();
for (const file of files) {
  const page = await read(file);
  pages.set(page.address, page);
}

const titles = new Map<string, string>();
for (const page of pages.values()) {
  const name = relative(dist, page.file).replaceAll("\\", "/");
  const say = (problem: string) => problems.push(`${name}: ${problem}`);
  if (!page.lang) say("<html> has no lang");
  if (!page.title) say("no title");
  if (!page.description) say("no description");
  if (!page.canonical.startsWith("https://")) say("no canonical address");
  if (page.h1 !== 1) say(`${page.h1} first-level headings`);
  if (page.withoutAlt > 0) say(`${page.withoutAlt} pictures without an alt`);
  const same = titles.get(`${page.lang} ${page.title}`);
  if (same && !page.noindex && !allowScaffold) say(`the same title as ${same}`);
  titles.set(`${page.lang} ${page.title}`, name);
  if (!allowScaffold && /scaffold: fill in|lorem ipsum/i.test(readFileSync(page.file, "utf8"))) say("scaffold text is left");
  for (const link of new Set(page.links)) {
    const problem = follow(page, link);
    if (problem) say(problem);
  }
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  console.error(`${problems.length} problems in ${pages.size} pages.`);
  process.exit(1);
}
console.log(`${pages.size} pages checked.`);

async function read(file: string): Promise<Page> {
  const address = `/${relative(dist, file).replaceAll("\\", "/")}`.replace(/index\.html$/, "");
  const page: Page = {
    file,
    address,
    ids: new Set(),
    links: [],
    lang: "",
    title: "",
    description: "",
    canonical: "",
    noindex: false,
    h1: 0,
    withoutAlt: 0,
  };
  // An attribute of each element that matches, or nothing when it has none.
  const rewriter = new HTMLRewriter();
  const attribute = (selector: string, name: string, take: (value: string) => void) =>
    rewriter.on(selector, {
      element(element) {
        const value = element.getAttribute(name);
        if (value !== null) take(value);
      },
    });
  const count = (selector: string, take: () => void) => rewriter.on(selector, { element: take });
  const link = (value: string) => page.links.push(value);

  attribute("html", "lang", (value) => {
    page.lang = value;
  });
  attribute('meta[name="description"]', "content", (value) => {
    page.description = value;
  });
  attribute('meta[name="robots"]', "content", (value) => {
    page.noindex = value.includes("noindex");
  });
  attribute('link[rel="canonical"]', "href", (value) => {
    page.canonical = value;
  });
  attribute("[id]", "id", (value) => page.ids.add(value));
  attribute('meta[property="og:image"]', "content", link);
  for (const name of ["href", "src", "poster"]) attribute(`[${name}]`, name, link);
  attribute("[srcset]", "srcset", (value) => {
    for (const part of value.split(",")) link(part.trim().split(/\s+/)[0] ?? "");
  });
  count("h1", () => {
    page.h1 += 1;
  });
  count("img:not([alt])", () => {
    page.withoutAlt += 1;
  });
  rewriter.on("head > title", {
    text(chunk) {
      page.title += chunk.text;
    },
  });
  await rewriter.transform(new Response(readFileSync(file))).text();
  return page;
}

/** What is wrong with a link within the site, if anything. Links elsewhere are not followed. */
function follow(page: Page, link: string): string | undefined {
  if (/^(mailto|tel|data|blob):/.test(link)) return undefined;
  const origin = page.canonical.startsWith("https://") ? new URL(page.canonical).origin : "https://site.invalid";
  if (!URL.canParse(link, origin + page.address)) return `"${link}" is not an address`;
  const url = new URL(link, origin + page.address);
  if (url.origin !== origin) return undefined;
  const path = decodeURIComponent(url.pathname);
  const target = pages.get(path);
  if (!target) {
    const file = join(dist, path);
    const isFile = existsSync(file) && statSync(file).isFile();
    // The 404 page's own address is the host's business.
    return isFile || path === "/404/" ? undefined : `"${link}" leads nowhere`;
  }
  const anchor = decodeURIComponent(url.hash.slice(1));
  return anchor && !target.ids.has(anchor) ? `"${link}": the page has no such place` : undefined;
}
