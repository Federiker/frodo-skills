// Removes build outputs and caches so the next build starts fresh: the packages' `dist` folders,
// the TypeScript and tool caches in `node_modules/.cache` and the coverage reports
@@if rust
// and Cargo's `target` folder (through `cargo clean`). `-- --js` skips Cargo; `-- --rust` skips the rest.
@@end
// Installed packages (`node_modules` itself) stay; run `bun install` only if those are the problem.
@@if rust
import { spawnSync } from "node:child_process";
@@end
import { existsSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
@@if rust
const onlyJs = process.argv.includes("--js");
const onlyRust = process.argv.includes("--rust");

if (!onlyRust) removeFolders();
if (!onlyJs) {
  const result = spawnSync("cargo", ["clean"], { cwd: root, stdio: "inherit" });
  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }
  process.exit(result.status ?? 1);
}
@@else
removeFolders();
@@end

function removeFolders() {
  const packages = readdirSync(join(root, "packages")).map((name) => `packages/${name}`);
  const folders = [
    "node_modules/.cache",
    "coverage",
@@if python
    ".pytest_cache",
    ".ruff_cache",
    ".coverage",
    "htmlcov",
@@end
@@if e2e
    "tests/e2e/test-results",
    "tests/e2e/playwright-report",
@@end
    ...packages.flatMap((path) => [`${path}/dist`, `${path}/coverage`, `${path}/node_modules/.cache`, `${path}/.astro`]),
  ];
  for (const folder of folders) {
    const path = join(root, folder);
    if (!existsSync(path)) continue;
    rmSync(path, { recursive: true, force: true });
    console.log(`Removed ${folder}`);
  }
}
