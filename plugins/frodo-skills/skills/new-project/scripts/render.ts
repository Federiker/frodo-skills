// Renders the project templates into an empty folder:
//
//   bun render.ts <target folder> <config.json>
//
// The config (written by the skill from the owner's answers) is
//   { "kind": "bun" | "rust" | "tauri" | "egui", "flags": [...], "vars": {...}, "versions": {...} }
// `versions` overrides ../versions.json key by key.
//
// Templates live in ../templates/<layer>/; a layer is copied when its condition holds (LAYERS
// below), later layers replacing earlier files at the same path. In paths, a segment starting
// with `dot-` becomes a dotfile (`dot-gitignore` → `.gitignore`), so the templates never act as
// this machine's own config, and a trailing `.tmpl` is dropped (`SKILL.md.tmpl` → `SKILL.md`, so
// claude.ai does not take a template for a second skill). In files and paths, `%%name%%` is a
// variable and `%%v.name%%` a version; lines `@@if <condition>`, `@@else` and `@@end` keep or drop the lines between them.
// A condition is space-separated terms that must all hold; a term is flags joined by `|` (any
// of them), each optionally negated with `!`. In JSON files, a comma before a closing bracket is
// dropped, so conditional entries can all end with one.
//
// Nothing is overwritten: the target may hold only .git, .claude and tmp, and the run stops
// before writing if any rendered file already exists.
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

interface Config {
  kind: "bun" | "rust" | "tauri" | "egui";
  flags?: string[];
  vars: Record<string, string>;
  versions?: Record<string, string>;
}

const LAYERS: { dir: string; when: string }[] = [
  { dir: "common", when: "" },
  { dir: "ts", when: "ts" },
  { dir: "ts-core", when: "bun|tauri|site" },
  { dir: "bun-cli", when: "bun cli" },
  { dir: "bun-server", when: "bun server" },
  { dir: "bun-web", when: "bun web" },
  { dir: "bun-site", when: "site" },
  { dir: "bun-mcp", when: "bun mcp" },
  { dir: "bun-db", when: "bun db" },
  { dir: "bun-telemetry", when: "bun otel" },
  { dir: "fake-llm", when: "fakellm" },
  { dir: "rust", when: "rust" },
  { dir: "rust-cli", when: "rust !tauri cli" },
  { dir: "rust-mcp", when: "rustmcp" },
  { dir: "rust-db", when: "rust db" },
  { dir: "rust-postgres", when: "rust postgres" },
  { dir: "rust-telemetry", when: "rust otel" },
  { dir: "tauri", when: "tauri" },
  { dir: "egui", when: "egui" },
  { dir: "e2e", when: "e2e" },
  { dir: "pm2", when: "pm2" },
  { dir: "pm2-postgres", when: "postgres" },
  { dir: "pm2-maildev", when: "maildev" },
  { dir: "pm2-oauth", when: "oauth" },
  { dir: "pm2-mockoon", when: "mockoon" },
  { dir: "pm2-dodo", when: "dodo" },
  { dir: "python", when: "python" },
  { dir: "claude-mcp", when: "mcp" },
  { dir: "github", when: "github" },
];

/** What each kind implies, before the owner's own flags. */
const KIND_FLAGS: Record<Config["kind"], string[]> = {
  bun: ["bun", "ts"],
  rust: ["rust"],
  tauri: ["tauri", "ts", "rust", "react", "client"],
  egui: ["egui", "rust"],
};

const KNOWN_FLAGS = new Set([
  "bun",
  "rust",
  "tauri",
  "egui",
  "ts",
  "react",
  "client",
  "cli",
  "server",
  "web",
  "site",
  "e2e",
  "mcp",
  "rustmcp",
  "pm2",
  "db",
  "sqlite",
  "postgres",
  "maildev",
  "fakecloud",
  "oauth",
  "mockoon",
  "dodo",
  "fakellm",
  "otel",
  "python",
  "github",
  "lfs",
  "private",
]);

const ALLOWED_IN_TARGET = new Set([".git", ".claude", "tmp"]);

const skillDir = resolve(import.meta.dir, "..");
const [targetArg, configArg] = process.argv.slice(2);
if (!targetArg || !configArg) fail("Usage: bun render.ts <target folder> <config.json>");

const target = resolve(targetArg);
const config = JSON.parse(readFileSync(resolve(configArg), "utf8")) as Config;
if (!(config.kind in KIND_FLAGS)) fail(`Unknown kind "${config.kind}": bun, rust, tauri or egui.`);

/** The local services run under pm2; each of these flags adds one (otel adds the trace viewer). */
const SERVICES = ["postgres", "maildev", "fakecloud", "oauth", "mockoon", "dodo", "fakellm", "otel"];

const flags = new Set([...KIND_FLAGS[config.kind], ...(config.flags ?? [])]);
for (const flag of flags) if (!KNOWN_FLAGS.has(flag)) fail(`Unknown flag "${flag}".`);
for (const derived of ["db", "rustmcp"]) if (flags.has(derived)) fail(`${derived} is derived from other flags.`);
if (flags.has("sqlite") && flags.has("postgres")) fail("Choose one database: sqlite or postgres.");
if (flags.has("tauri") && flags.has("mcp")) fail("An MCP server is a bun or rust project, not a tauri one.");
if (flags.has("egui") && flags.has("mcp")) fail("An MCP server is a bun or rust project, not an egui one.");
if (flags.has("egui") && flags.has("cli")) {
  fail("An egui project is the desktop app alone; a command-line program is a rust project.");
}
if (flags.has("web")) flags.add("react");
if (flags.has("sqlite") || flags.has("postgres")) flags.add("db");
if (flags.has("rust") && !flags.has("tauri") && flags.has("mcp")) flags.add("rustmcp");
// The fake LLM and the site are TypeScript packages with their own tests, also in a Rust project; the
// site's components are React.
if (flags.has("fakellm")) flags.add("ts");
if (flags.has("site")) for (const flag of ["ts", "react"]) flags.add(flag);
if (SERVICES.some((service) => flags.has(service))) flags.add("pm2");
if (flags.has("e2e") && !flags.has("react")) {
  fail("e2e needs a web interface (web, site or tauri); an egui app is tested with egui_kittest instead.");
}
if (config.kind === "bun" && !["cli", "server", "web", "site", "mcp"].some((flag) => flags.has(flag))) {
  console.warn("A bun project with none of cli, server, web, site, mcp: only the core package is rendered.");
}

const versions: Record<string, string> = {
  ...(JSON.parse(readFileSync(join(skillDir, "versions.json"), "utf8")) as Record<string, string>),
  ...config.versions,
};
// Left for the skill to write after rendering; `grep -rn "scaffold: fill in"` finds every one.
const FILL_IN = "<!-- scaffold: fill in -->";
const vars: Record<string, string> = {
  date: ukDate(new Date()),
  year: String(new Date().getFullYear()),
  decisions: FILL_IN,
  layout: FILL_IN,
  intro: FILL_IN,
  // The tests' coverage threshold, in percent, on every measure the tools report.
  coverage: "80",
  ...config.vars,
};
vars.htmlLang ??= vars.english === "US" ? "en-US" : "en-GB";
// The window buttons' words in the project's English (the app's own title bar, templates/tauri and egui).
vars.minimizeWord ??= vars.english === "US" ? "Minimize" : "Minimise";
vars.maximizeWord ??= vars.english === "US" ? "Maximize" : "Maximise";
// Windows' language code for the program's version information (templates/egui's app.rc).
vars.windowsLanguage ??= vars.english === "US" ? "0409" : "0809";
for (const required of ["name", "snake", "title", "description", "scope", "license", "english", "typosLocale"]) {
  if (!vars[required]) fail(`vars.${required} is missing.`);
}
if (flags.has("tauri") && !vars.identifier) fail("vars.identifier is missing (Tauri's bundle identifier).");
if (flags.has("egui") && !vars.identifier) {
  fail("vars.identifier is missing (the installer's identifier and the name of the settings' folder).");
}
if (!/^\d{1,3}$/.test(vars.coverage ?? "") || Number(vars.coverage) > 100) {
  fail(`vars.coverage must be a whole percentage, such as 80: ${vars.coverage}.`);
}

// The target: an empty folder, or one holding only what a fresh checkout or session may have.
mkdirSync(target, { recursive: true });
const present = readdirSync(target).filter((entry) => !ALLOWED_IN_TARGET.has(entry));
if (present.length > 0) fail(`The target is not empty: ${present.join(", ")}. Nothing was written.`);

/** Files copied as they are, byte for byte: never read as text, never filled in (the app's bundled font). */
const BINARY = /\.(ttf|otf|woff2?|png|ico|icns|jpe?g|gif|webp)$/i;

// Collect every file first, so nothing is written when anything is wrong.
const files = new Map<string, { content: string | Buffer; layer: string }>();
for (const layer of LAYERS) {
  if (!holds(layer.when)) continue;
  const root = join(skillDir, "templates", layer.dir);
  if (!existsSync(root)) continue;
  for (const source of walk(root)) {
    const relativePath = relative(root, source).split(/[\\/]/).map(outputSegment).join("/");
    const path = substitute(relativePath, source);
    if (BINARY.test(path)) {
      files.set(path, { content: readFileSync(source), layer: layer.dir });
      continue;
    }
    let content = substitute(applyConditions(readFileSync(source, "utf8"), source), source);
    // Conditional entries may all end with a comma; JSON allows none before a closing bracket.
    if (/\.jsonc?$/.test(path)) content = content.replace(/,(\s*[}\]])/g, "$1");
    files.set(path, { content, layer: layer.dir });
  }
}

const clashes = [...files.keys()].filter((path) => existsSync(join(target, path)));
if (clashes.length > 0) fail(`These files already exist: ${clashes.join(", ")}. Nothing was written.`);

for (const [path, { content }] of files) {
  const destination = join(target, path);
  mkdirSync(dirname(destination), { recursive: true });
  const text =
    typeof content === "string" && (path.endsWith(".bat") || path.endsWith(".cmd"))
      ? content.replace(/\r?\n/g, "\r\n")
      : content;
  writeFileSync(destination, text);
}
mkdirSync(join(target, "tmp"), { recursive: true });

const byLayer = new Map<string, number>();
for (const { layer } of files.values()) byLayer.set(layer, (byLayer.get(layer) ?? 0) + 1);
console.log(`Rendered ${files.size} files into ${target}`);
console.log(`Flags: ${[...flags].sort().join(", ")}`);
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
  for (const line of text.split("\n")) {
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
    return value;
  });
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

function ukDate(date: Date): string {
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}
