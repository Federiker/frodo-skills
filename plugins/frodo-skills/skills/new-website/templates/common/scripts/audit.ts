// Looks for unused code and dependencies (Knip, knip.jsonc) and for known vulnerabilities in the installed npm
// packages (`bun audit`). Both run; the script fails if either did.
import { spawnSync } from "node:child_process";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const failed: string[] = [];
for (const [name, args] of [
  ["Knip", ["x", "knip"]],
  ["bun audit", ["audit"]],
] as const) {
  console.log(`\n== ${name}`);
  const result = spawnSync("bun", args, { cwd: root, stdio: "inherit" });
  if (result.error) console.error(result.error.message);
  if (result.status !== 0) failed.push(name);
}
if (failed.length > 0) {
  console.error(`\nFailed: ${failed.join(", ")}`);
  process.exit(1);
}
console.log("\nAll checks passed.");
