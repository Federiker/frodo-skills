// Checks every entry of ../versions.json against its registry in one go and prints only what is out
// of date, so refreshing the versions costs one command:
//
//   bun check-versions.ts            # report
//   bun check-versions.ts --write    # also update versions.json
//
// npm packages, crates (the crates.io sparse index), PyPI packages and mise tools (`mise latest`)
// are looked up in parallel. A caret or tilde range keeps its prefix. The rules the templates rely
// on are kept: TypeScript stays on 5.x, Tauri's and egui's crates on their major (for a 0.x crate,
// its minor: 0.38 to 0.39 breaks as 1.x to 2.x does), @vitest/coverage-v8 on
// vitest's version, the OpenTelemetry API in sdk-trace's peer range, Python one minor behind the
// newest (so packages have wheels), and `rustMinor` and `uvBuild` follow `rust` and `uv`.
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Source =
  | { mise: string }
  | { npm: string; major?: number }
  | { crate: string; majorOnly?: boolean }
  | { pypi: string };

const SOURCES: Record<string, Source> = {
  bun: { mise: "bun" },
  node: { mise: "node@24" },
  rust: { mise: "rust" },
  cargoBinstall: { mise: "cargo-binstall" },
  cargoNextest: { crate: "cargo-nextest" },
  cargoMachete: { crate: "cargo-machete" },
  cargoLlvmCov: { crate: "cargo-llvm-cov" },
  cargoDeny: { mise: "cargo-deny" },
  typos: { mise: "typos" },
  lychee: { mise: "lychee" },
  lefthook: { mise: "lefthook" },
  pm2: { npm: "pm2" },
  fakecloud: { mise: "github:faiscadev/fakecloud" },
  jaeger: { mise: "github:jaegertracing/jaeger" },
  uv: { mise: "uv" },
  pytest: { pypi: "pytest" },
  pytestCov: { pypi: "pytest-cov" },
  ruff: { pypi: "ruff" },
  ty: { pypi: "ty" },
  biome: { npm: "@biomejs/biome" },
  typescript: { npm: "typescript", major: 5 },
  typesBun: { npm: "@types/bun" },
  knip: { npm: "knip" },
  vitest: { npm: "vitest" },
  vite: { npm: "vite" },
  vitePluginReact: { npm: "@vitejs/plugin-react" },
  react: { npm: "react" },
  typesReact: { npm: "@types/react" },
  typesReactDom: { npm: "@types/react-dom" },
  happyDom: { npm: "happy-dom" },
  testingLibraryReact: { npm: "@testing-library/react" },
  testingLibraryJestDom: { npm: "@testing-library/jest-dom" },
  testingLibraryUserEvent: { npm: "@testing-library/user-event" },
  zod: { npm: "zod" },
  tauriApi: { npm: "@tauri-apps/api" },
  tauriCli: { npm: "@tauri-apps/cli" },
  playwright: { npm: "@playwright/test" },
  embeddedPostgres: { npm: "embedded-postgres" },
  maildev: { npm: "maildev" },
  fastCheck: { npm: "fast-check" },
  mitata: { npm: "mitata" },
  mcpSdk: { npm: "@modelcontextprotocol/server" },
  mcpInspector: { npm: "@modelcontextprotocol/inspector" },
  drizzleOrm: { npm: "drizzle-orm" },
  drizzleKit: { npm: "drizzle-kit" },
  libsqlClient: { npm: "@libsql/client" },
  pglite: { npm: "@electric-sql/pglite" },
  postgresJs: { npm: "postgres" },
  otelSdk: { npm: "@opentelemetry/sdk-trace" },
  otelExporter: { npm: "@opentelemetry/exporter-trace-otlp-http" },
  otelSemconv: { npm: "@opentelemetry/semantic-conventions" },
  anthropicSdk: { npm: "@anthropic-ai/sdk" },
  openaiSdk: { npm: "openai" },
  oauth2MockServer: { npm: "oauth2-mock-server" },
  mockoonCli: { npm: "@mockoon/cli" },
  astro: { npm: "astro" },
  astroReact: { npm: "@astrojs/react" },
  astroCheck: { npm: "@astrojs/check" },
  crateTauri: { crate: "tauri", majorOnly: true },
  crateTauriBuild: { crate: "tauri-build", majorOnly: true },
  crateTauriPluginSingleInstance: { crate: "tauri-plugin-single-instance", majorOnly: true },
  crateSerde: { crate: "serde" },
  crateSerdeJson: { crate: "serde_json", majorOnly: true },
  crateDivan: { crate: "divan" },
  crateProptest: { crate: "proptest" },
  crateRmcp: { crate: "rmcp" },
  crateSchemars: { crate: "schemars" },
  crateTokio: { crate: "tokio" },
  crateSqlx: { crate: "sqlx" },
  crateOpentelemetry: { crate: "opentelemetry" },
  crateTracing: { crate: "tracing" },
  crateTracingOpentelemetry: { crate: "tracing-opentelemetry" },
  crateTracingSubscriber: { crate: "tracing-subscriber" },
  // egui, eframe and egui_kittest move together; egui-phosphor follows them.
  crateEgui: { crate: "egui", majorOnly: true },
  crateEguiPhosphor: { crate: "egui-phosphor", majorOnly: true },
  crateRfd: { crate: "rfd", majorOnly: true },
  crateEmbedResource: { crate: "embed-resource" },
  crateImage: { crate: "image", majorOnly: true },
  crateInterprocess: { crate: "interprocess", majorOnly: true },
  crateWhoami: { crate: "whoami" },
  crateJiff: { crate: "jiff" },
  crateTempfile: { crate: "tempfile" },
  cargoPackager: { crate: "cargo-packager" },
  resvgJs: { npm: "@resvg/resvg-js" },
};
/** Entries set from others below, or by hand (`mise`: the oldest mise the projects accept). */
const DERIVED = new Set(["mise", "rustMinor", "uvBuild", "vitestCoverage", "otelApi", "pythonMinor", "pythonTarget"]);

const file = join(import.meta.dir, "..", "versions.json");
const versions = JSON.parse(readFileSync(file, "utf8")) as Record<string, string>;
const write = process.argv.includes("--write");

const unknown = Object.keys(versions).filter((key) => !(key in SOURCES) && !DERIVED.has(key));
if (unknown.length > 0) console.log(`No source for: ${unknown.join(", ")} (add them to SOURCES).`);

const changes: string[] = [];
const notes: string[] = [];
const failures: string[] = [];

const latest = await Promise.all(
  Object.entries(SOURCES)
    .filter(([key]) => key in versions)
    .map(async ([key, source]) => {
      try {
        return [key, await lookup(source)] as const;
      } catch (error) {
        failures.push(`${key}: ${error instanceof Error ? error.message : String(error)}`);
        return [key, undefined] as const;
      }
    }),
);

for (const [key, found] of latest) {
  if (!found) continue;
  const source = SOURCES[key];
  const pinned = versions[key] ?? "";
  if (source && "crate" in source && source.majorOnly) {
    if (breakingPart(found) !== breakingPart(pinned)) {
      notes.push(`${key}: ${pinned} → a new major, ${found}; kept (check the templates first)`);
    }
    continue;
  }
  update(key, found);
}

// The derived entries.
if (versions.rust) set("rustMinor", versions.rust.split(".").slice(0, 2).join("."));
if (versions.uv) {
  const [major, minor] = versions.uv.split(".").map(Number);
  set("uvBuild", `>=${versions.uv},<${major}.${(minor ?? 0) + 1}`);
}
if (versions.vitest) set("vitestCoverage", versions.vitest);
if (versions.otelSdk) await otelApi();
if (versions.pythonMinor) await python();

if (failures.length > 0) console.log(`Could not check:\n  ${failures.join("\n  ")}`);
if (notes.length > 0) console.log(`To decide:\n  ${notes.join("\n  ")}`);
if (changes.length === 0) {
  console.log("Every checked entry is up to date.");
} else {
  console.log(`${write ? "Updated" : "Out of date"}:\n  ${changes.join("\n  ")}`);
  if (write) writeFileSync(file, `${JSON.stringify(versions, null, 2)}\n`);
  else console.log("Run with --write to update versions.json.");
}

/** The part of a version that Cargo treats as breaking: the major, or for 0.x the minor too (0.38). */
function breakingPart(version: string): string {
  const [major = "", minor = ""] = version.replace(/^[\^~]/, "").split(".");
  return major === "0" ? `0.${minor}` : major;
}

/** Records a newer version, keeping the pinned entry's ^ or ~. */
function update(key: string, found: string) {
  const pinned = versions[key] ?? "";
  const prefix = /^[\^~]/.exec(pinned)?.[0] ?? "";
  set(key, `${prefix}${found}`);
}

function set(key: string, value: string) {
  if (versions[key] === value) return;
  changes.push(`${key}: ${versions[key]} → ${value}`);
  versions[key] = value;
}

async function lookup(source: Source): Promise<string> {
  if ("mise" in source) return run("mise", ["latest", source.mise]);
  if ("npm" in source) return source.major === undefined ? npmLatest(source.npm) : npmInMajor(source.npm, source.major);
  if ("crate" in source) return crateLatest(source.crate);
  return pypiLatest(source.pypi);
}

async function npmLatest(name: string): Promise<string> {
  const body = (await json(`https://registry.npmjs.org/${name}/latest`)) as { version: string };
  return body.version;
}

async function npmInMajor(name: string, major: number): Promise<string> {
  const body = (await json(`https://registry.npmjs.org/${name}`, { accept: "application/vnd.npm.install-v1+json" })) as {
    versions: Record<string, unknown>;
  };
  const found = Object.keys(body.versions)
    .filter((version) => /^\d+\.\d+\.\d+$/.test(version) && version.startsWith(`${major}.`))
    .sort(compare)
    .at(-1);
  if (!found) throw new Error(`no ${major}.x release`);
  return found;
}

async function crateLatest(name: string): Promise<string> {
  // The sparse index: one JSON line per version, no rate limit (unlike the crates.io API).
  const lower = name.toLowerCase();
  const path =
    lower.length <= 2
      ? `${lower.length}/${lower}`
      : lower.length === 3
        ? `3/${lower[0]}/${lower}`
        : `${lower.slice(0, 2)}/${lower.slice(2, 4)}/${lower}`;
  const response = await fetch(`https://index.crates.io/${path}`);
  if (!response.ok) throw new Error(`index ${response.status}`);
  const found = (await response.text())
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line) as { vers: string; yanked: boolean })
    .filter(({ vers, yanked }) => !yanked && /^\d+\.\d+\.\d+$/.test(vers))
    .map(({ vers }) => vers)
    .sort(compare)
    .at(-1);
  if (!found) throw new Error("no stable release");
  return found;
}

async function pypiLatest(name: string): Promise<string> {
  const body = (await json(`https://pypi.org/pypi/${name}/json`)) as { info: { version: string } };
  return body.info.version;
}

/** The OpenTelemetry API must be in @opentelemetry/sdk-trace's peer range. */
async function otelApi() {
  const sdk = versions.otelSdk?.replace(/^[\^~]/, "") ?? "";
  const body = (await json(`https://registry.npmjs.org/@opentelemetry/sdk-trace/${sdk}`)) as {
    peerDependencies?: Record<string, string>;
  };
  const range = body.peerDependencies?.["@opentelemetry/api"];
  const lower = range ? /\d+\.\d+\.\d+/.exec(range)?.[0] : undefined;
  if (lower) set("otelApi", `~${lower}`);
  else notes.push(`otelApi: no peer range found for @opentelemetry/sdk-trace ${sdk}; check by hand`);
}

/** One minor behind the newest Python. */
async function python() {
  const [major, minor] = (await run("mise", ["latest", "python"])).split(".").map(Number);
  if (major === undefined || minor === undefined) return;
  set("pythonMinor", `${major}.${minor - 1}`);
  set("pythonTarget", `${major}${minor - 1}`);
}

async function json(url: string, headers: Record<string, string> = {}): Promise<unknown> {
  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response.json();
}

function run(command: string, args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    // stdin closed and output read here: mise must not wait for input or hold this process's pipes.
    const child = spawn(command, args, { stdio: ["ignore", "pipe", "pipe"], shell: process.platform === "win32" });
    let out = "";
    child.stdout.on("data", (chunk) => {
      out += chunk;
    });
    child.on("error", reject);
    child.on("close", (code) => {
      const version = out.trim().split(/\s+/).at(-1) ?? "";
      if (code === 0 && /^\d/.test(version)) resolve(version);
      else reject(new Error(`${command} ${args.join(" ")} failed`));
    });
  });
}

function compare(a: string, b: string): number {
  const [x, y] = [a, b].map((version) => version.split(".").map(Number));
  for (let i = 0; i < 3; i += 1) {
    const difference = (x?.[i] ?? 0) - (y?.[i] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
}
