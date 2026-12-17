// Checks every entry of ../versions.json against its registry in one go and prints only what is out
// of date, so refreshing the versions costs one command:
//
//   bun check-versions.ts            # report
//   bun check-versions.ts --write    # also update versions.json
//
// npm packages and mise tools (`mise latest`) are looked up in parallel. A caret range keeps its
// prefix. TypeScript stays on 5.x and @vitest/coverage-v8 on vitest's version. The same rules and
// format as new-project's check-versions.ts.
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Source = { mise: string } | { npm: string; major?: number };

const SOURCES: Record<string, Source> = {
  bun: { mise: "bun" },
  node: { mise: "node@24" },
  typos: { mise: "typos" },
  lychee: { mise: "lychee" },
  lefthook: { mise: "lefthook" },
  pm2: { npm: "pm2" },
  biome: { npm: "@biomejs/biome" },
  typescript: { npm: "typescript", major: 5 },
  typesBun: { npm: "@types/bun" },
  knip: { npm: "knip" },
  vitest: { npm: "vitest" },
  playwright: { npm: "@playwright/test" },
  axePlaywright: { npm: "@axe-core/playwright" },
  astro: { npm: "astro" },
  astroCheck: { npm: "@astrojs/check" },
  astroSitemap: { npm: "@astrojs/sitemap" },
  astroRss: { npm: "@astrojs/rss" },
  astroReact: { npm: "@astrojs/react" },
  react: { npm: "react" },
  typesReact: { npm: "@types/react" },
  typesReactDom: { npm: "@types/react-dom" },
  wrangler: { npm: "wrangler" },
};
/** Set from others below, or by hand (`mise`: the oldest mise the projects accept). */
const DERIVED = new Set(["mise", "vitestCoverage"]);

const file = join(import.meta.dir, "..", "versions.json");
const versions = JSON.parse(readFileSync(file, "utf8")) as Record<string, string>;
const write = process.argv.includes("--write");

const unknown = Object.keys(versions).filter((key) => !(key in SOURCES) && !DERIVED.has(key));
if (unknown.length > 0) console.log(`No source for: ${unknown.join(", ")} (add them to SOURCES).`);

const changes: string[] = [];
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
  if (found) set(key, `${/^[\^~]/.exec(versions[key] ?? "")?.[0] ?? ""}${found}`);
}
if (versions.vitest) set("vitestCoverage", versions.vitest);

if (failures.length > 0) console.log(`Could not check:\n  ${failures.join("\n  ")}`);
if (changes.length === 0) {
  console.log("Every checked entry is up to date.");
} else {
  console.log(`${write ? "Updated" : "Out of date"}:\n  ${changes.join("\n  ")}`);
  if (write) writeFileSync(file, `${JSON.stringify(versions, null, 2)}\n`);
  else console.log("Run with --write to update versions.json.");
}

function set(key: string, value: string) {
  if (versions[key] === value) return;
  changes.push(`${key}: ${versions[key]} → ${value}`);
  versions[key] = value;
}

async function lookup(source: Source): Promise<string> {
  if ("mise" in source) return run("mise", ["latest", source.mise]);
  if (source.major === undefined) {
    return ((await json(`https://registry.npmjs.org/${source.npm}/latest`)) as { version: string }).version;
  }
  const body = (await json(`https://registry.npmjs.org/${source.npm}`, {
    accept: "application/vnd.npm.install-v1+json",
  })) as { versions: Record<string, unknown> };
  const found = Object.keys(body.versions)
    .filter((version) => /^\d+\.\d+\.\d+$/.test(version) && version.startsWith(`${source.major}.`))
    .sort(compare)
    .at(-1);
  if (!found) throw new Error(`no ${source.major}.x release`);
  return found;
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
