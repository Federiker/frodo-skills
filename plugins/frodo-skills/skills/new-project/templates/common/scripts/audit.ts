// Looks for unused code and dependencies and for known vulnerabilities:
// - Knip (knip.jsonc): unused files, exports, types and dependencies, and import cycles;
// - `bun audit`: known vulnerabilities in the installed npm packages;
@@if rust
// - cargo-machete: unused dependencies in the Rust crates;
// - cargo-deny (deny.toml): licences, banned crates, sources and RustSec advisories.
// The two Cargo tools come from mise.toml: when one is not installed, it is skipped with how to
// install it. `mise run audit -- --js` or `-- --rust` runs one side only.
@@end
// Every check runs; the script fails if any of them did.
import { spawnSync } from "node:child_process";
import { join } from "node:path";

interface Check {
  name: string;
  command: string;
  args: string[];
  install?: string;
}

const root = join(import.meta.dir, "..");
@@if rust
const onlyJs = process.argv.includes("--js");
const onlyRust = process.argv.includes("--rust");
@@end

const checks: Check[] = [
@@if rust
  ...(onlyRust
    ? []
    : [
        { name: "Knip", command: "bun", args: ["x", "knip"] },
        { name: "bun audit", command: "bun", args: ["audit"] },
      ]),
  ...(onlyJs
    ? []
    : [
        { name: "cargo-machete", command: "cargo", args: ["machete"], install: "mise install" },
        { name: "cargo-deny", command: "cargo", args: ["deny", "check"], install: "mise install" },
      ]),
@@else
  { name: "Knip", command: "bun", args: ["x", "knip"] },
  { name: "bun audit", command: "bun", args: ["audit"] },
@@end
];

const cargoCommands = checks.some((check) => check.install)
  ? (spawnSync("cargo", ["--list"], { cwd: root, encoding: "utf8" }).stdout ?? "")
  : "";
const installed = (subcommand: string | undefined) =>
  cargoCommands.split(/\r?\n/).some((line) => line.trim().split(/\s+/)[0] === subcommand);

const failed: string[] = [];
const skipped: string[] = [];
for (const check of checks) {
  if (check.install && !installed(check.args[0])) {
    skipped.push(`${check.name} is not installed (${check.install})`);
    continue;
  }
  console.log(`\n== ${check.name}`);
  const result = spawnSync(check.command, check.args, { cwd: root, stdio: "inherit" });
  if (result.error) console.error(result.error.message);
  if (result.status !== 0) failed.push(check.name);
}

console.log("");
for (const line of skipped) console.log(`Skipped: ${line}`);
if (failed.length > 0) {
  console.error(`Failed: ${failed.join(", ")}`);
  process.exit(1);
}
console.log("All checks passed.");
