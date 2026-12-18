// Renders the site templates into an empty folder:
//
//   bun render.ts <target folder> <config.json>
//
// The config (written by the skill from the owner's answers) is
//   { "flags": [...], "vars": {...}, "fonts": [...], "palette": {...}, "versions": {...} }
// `fonts` comes from fonts.ts, `palette` is palette.ts's input, and `versions` overrides
// ../versions.json key by key. ../questions.md lists every flag and variable.
//
// Templates live in ../templates/<layer>/; a layer is copied when its condition holds (LAYERS
// below), later layers replacing earlier files at the same path. In paths, a segment starting
// with `dot-` becomes a dotfile (`dot-gitignore` → `.gitignore`), so the templates never act as
// this machine's own config, and a trailing `.tmpl` is dropped (`SKILL.md.tmpl` → `SKILL.md`, so
// claude.ai does not take a template for a second skill). In files and paths, `%%name%%` is a
// variable and `%%v.name%%` a version; lines `@@if <condition>`, `@@else` and `@@end` keep or
// drop the lines between them. A condition is space-separated terms that must all hold; a term
// is flags joined by `|` (any of them), each optionally negated with `!`. In JSON files, a comma before a closing bracket is
// dropped, so conditional entries can all end with one.
//
// Nothing is overwritten: the target may hold only .git, .claude and tmp, and the run stops
// before writing if any rendered file already exists.
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

import { type FontChoice, fontFilesModule, fontsCss, fontsList } from "./font-choice";
import { type PaletteInput, tokensCss } from "./palette";

interface Config {
  flags?: string[];
  vars: Record<string, string>;
  fonts: FontChoice[];
  palette: PaletteInput;
  versions?: Record<string, string>;
}

const LAYERS: { dir: string; when: string; replacesOnly?: boolean }[] = [
  { dir: "common", when: "" },
  { dir: "about", when: "about" },
  { dir: "prose", when: "blog|guide|faq" },
  { dir: "blog", when: "blog" },
  { dir: "guide", when: "guide" },
  { dir: "faq", when: "faq" },
  { dir: "contact", when: "contact" },
  // The strings in Italian, for a site whose default language it is: only those of the pages the site has.
  { dir: "italian", when: "italian", replacesOnly: true },
  { dir: "theme-switch", when: "themeswitch" },
  { dir: "analytics", when: "analytics" },
  { dir: "pm2", when: "pm2" },
  { dir: "github", when: "github" },
  { dir: "github-pages", when: "githubpages" },
  { dir: "cloudflare", when: "cloudflare" },
  { dir: "host-headers", when: "cloudflare|netlify" },
  { dir: "mit", when: "mit" },
  { dir: "rights-reserved", when: "!mit" },
];

const KNOWN_FLAGS = new Set([
  "about",
  "blog",
  "guide",
  "faq",
  "contact",
  "react",
  "themeswitch",
  "darkonly",
  "lightonly",
  "analytics",
  "pm2",
  "github",
  "githubpages",
  "cloudflare",
  "netlify",
  "lfs",
  "mit",
]);

const REQUIRED = [
  "name",
  "title",
  "description",
  "locale",
  "language",
  "url",
  "english",
  "typosLocale",
  "license",
  "copyright",
];

const ALLOWED_IN_TARGET = new Set([".git", ".claude", "tmp"]);

const skillDir = resolve(import.meta.dir, "..");
const [targetArg, configArg] = process.argv.slice(2);
if (!targetArg || !configArg) fail("Usage: bun render.ts <target folder> <config.json>");

const target = resolve(targetArg);
const config = JSON.parse(readFileSync(resolve(configArg), "utf8")) as Config;
if (!config.vars || !config.fonts?.length || !config.palette) fail("The config needs vars, fonts and palette.");

const flags = new Set(config.flags ?? []);
for (const flag of flags) if (!KNOWN_FLAGS.has(flag)) fail(`Unknown flag "${flag}".`);
if (["cloudflare", "netlify", "githubpages"].filter((host) => flags.has(host)).length > 1) fail("Choose one host.");
if (["darkonly", "lightonly", "themeswitch"].filter((theme) => flags.has(theme)).length > 1) {
  fail("Choose one of darkonly, lightonly and themeswitch.");
}
if (flags.has("githubpages")) flags.add("github");
// Not asked for: the default language decides.
if (/^it\b/i.test(config.vars.locale ?? "")) flags.add("italian");
if (!/^en\b/i.test(config.vars.locale ?? "")) flags.add("foreign");

const versions: Record<string, string> = {
  ...(JSON.parse(readFileSync(join(skillDir, "versions.json"), "utf8")) as Record<string, string>),
  ...config.versions,
};
// Left for the skill to write after rendering; `grep -rn "scaffold: fill in"` finds every one.
const FILL_IN = "<!-- scaffold: fill in -->";
const vars: Record<string, string> = {
  date: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }),
  isoDate: new Date().toISOString().slice(0, 10),
  year: String(new Date().getFullYear()),
  decisions: FILL_IN,
  identity: FILL_IN,
  intro: FILL_IN,
  contactEmail: "",
  cloudflareProject: config.vars.name ?? "",
  analyticsScript: "",
  analyticsAttributes: "{}",
  analyticsConnect: "",
  fontDependencies: config.fonts.map((font) => `"${font.package}": "${font.version}",`).join("\n    "),
  fontsList: fontsList(config.fonts),
  ...config.vars,
};
for (const required of REQUIRED) if (!vars[required]) fail(`vars.${required} is missing.`);
if (!URL.canParse(vars.url ?? "") || !vars.url?.startsWith("https://")) fail("vars.url must be an https:// address.");
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(vars.name ?? "")) fail("vars.name must be kebab-case.");
for (const key of ["title", "description", "copyright", "language"]) {
  if (/['"]/.test(vars[key] ?? "")) fail(`vars.${key} has a straight quotation mark or apostrophe: use ’ “ ”.`);
}
if (flags.has("analytics") && !vars.analyticsScript) fail("vars.analyticsScript is missing (flag analytics).");

// The target: an empty folder, or one holding only what a fresh checkout or session may have.
mkdirSync(target, { recursive: true });
const present = readdirSync(target).filter((entry) => !ALLOWED_IN_TARGET.has(entry));
if (present.length > 0) fail(`The target is not empty: ${present.join(", ")}. Nothing was written.`);

// Collect every file first, so nothing is written when anything is wrong.
const files = new Map<string, { content: string; layer: string }>();
for (const layer of LAYERS) {
  if (!holds(layer.when)) continue;
  const root = join(skillDir, "templates", layer.dir);
  if (!existsSync(root)) fail(`The layer ${layer.dir} has no templates.`);
  for (const source of walk(root)) {
    const relativePath = relative(root, source).split(/[\\/]/).map(outputSegment).join("/");
    const path = substitute(relativePath, source);
    if (layer.replacesOnly && !files.has(path)) continue;
    let content = substitute(applyConditions(readFileSync(source, "utf8"), source), source);
    // Conditional entries may all end with a comma; JSON allows none before a closing bracket.
    if (/\.jsonc?$/.test(path)) content = content.replace(/,(\s*[}\]])/g, "$1");
    files.set(path, { content, layer: layer.dir });
  }
}
const mode = flags.has("darkonly") ? "dark" : flags.has("lightonly") ? "light" : "both";
files.set("src/styles/tokens.css", { content: tokensCss({ ...config.palette, mode }), layer: "palette" });
files.set("src/styles/fonts.css", { content: fontsCss(config.fonts), layer: "fonts" });
files.set("src/font-files.ts", { content: fontFilesModule(config.fonts), layer: "fonts" });

// The templates are in UK spelling; a US project gets US spelling throughout, identifiers and class names included.
if (vars.english === "US") for (const file of files.values()) file.content = americanise(file.content);

const clashes = [...files.keys()].filter((path) => existsSync(join(target, path)));
if (clashes.length > 0) fail(`These files already exist: ${clashes.join(", ")}. Nothing was written.`);

for (const [path, { content }] of files) {
  const destination = join(target, path);
  mkdirSync(dirname(destination), { recursive: true });
  const text = path.endsWith(".bat") || path.endsWith(".cmd") ? content.replace(/\r?\n/g, "\r\n") : content;
  writeFileSync(destination, text);
}
mkdirSync(join(target, "tmp"), { recursive: true });

const byLayer = new Map<string, number>();
for (const { layer } of files.values()) byLayer.set(layer, (byLayer.get(layer) ?? 0) + 1);
console.log(`Rendered ${files.size} files into ${target}`);
console.log(`Flags: ${[...flags].sort().join(", ") || "none"}`);
console.log(`Layers: ${[...byLayer].map(([layer, count]) => `${layer} (${count})`).join(", ")}`);

function holds(condition: string): boolean {
  return condition
    .split(/\s+/)
    .filter(Boolean)
    .every((term) =>
      term.split("|").some((option) => (option.startsWith("!") ? !flags.has(option.slice(1)) : flags.has(option))),
    );
}

function applyConditions(text: string, source: string): string {
  const out: string[] = [];
  // Whether each open block's lines are kept; a line is kept when every enclosing block's are.
  const stack: boolean[] = [];
  const keeping = () => stack.every(Boolean);
  for (const line of text.replace(/\r\n/g, "\n").split("\n")) {
    const directive = line.trim();
    if (directive.startsWith("@@if ")) {
      stack.push(holds(directive.slice(5)));
    } else if (directive === "@@else") {
      if (stack.length === 0) fail(`${source}: @@else without @@if.`);
      stack.push(!stack.pop());
    } else if (directive === "@@end") {
      if (stack.length === 0) fail(`${source}: @@end without @@if.`);
      stack.pop();
    } else if (directive.startsWith("@@")) {
      fail(`${source}: unknown directive "${directive}".`);
    } else if (keeping()) {
      out.push(line);
    }
  }
  if (stack.length > 0) fail(`${source}: @@if without @@end.`);
  return out.join("\n");
}

function substitute(text: string, source: string): string {
  return text.replace(/%%([\w.]+)%%/g, (_, key: string) => {
    const value = key.startsWith("v.") ? versions[key.slice(2)] : vars[key];
    if (value === undefined) fail(`${source}: no value for %%${key}%%.`);
    // The value is a JSON string's inside in JSON and Astro/TypeScript strings alike, unless it is code of its own.
    if (key === "fontDependencies" || key === "fontsList" || key === "analyticsAttributes") return value;
    return /\.(json|jsonc|ts)$/.test(source) ? JSON.stringify(value).slice(1, -1) : value;
  });
}

function americanise(text: string): string {
  const words: [RegExp, string][] = [
    [/([Cc])olour/g, "$1olor"],
    [/([Cc])entred/g, "$1entered"],
    [/([Ll])icence/g, "$1icense"],
    [/([Bb])ehaviour/g, "$1ehavior"],
    [/([Oo])rganis/g, "$1rganiz"],
    [/([Nn])ormalis/g, "$1ormaliz"],
  ];
  return words.reduce((result, [from, to]) => result.replace(from, to), text);
}

function outputSegment(segment: string): string {
  const named = segment.endsWith(".tmpl") ? segment.slice(0, -5) : segment;
  return named.startsWith("dot-") ? `.${named.slice(4)}` : named;
}

function* walk(folder: string): Generator<string> {
  for (const entry of readdirSync(folder).sort()) {
    const path = join(folder, entry);
    if (statSync(path).isDirectory()) yield* walk(path);
    else yield path;
  }
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}
