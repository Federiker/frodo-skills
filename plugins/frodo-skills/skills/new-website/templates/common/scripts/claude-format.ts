// Claude Code's hook after each file edit (.claude/settings.json): formats the file an agent just
// wrote, and applies the safe lint fixes, as the pre-commit hook would, so its diffs stay clean
// between commits. It never fails the edit: a file that does not parse yet is left for the checks.
import { spawnSync } from "node:child_process";
import { delimiter, extname, join, relative } from "node:path";

const root = join(import.meta.dir, "..");
let file: string | undefined;
try {
  file = (JSON.parse(await Bun.stdin.text()) as { tool_input?: { file_path?: string } }).tool_input?.file_path;
} catch {
  process.exit(0);
}
if (!file || relative(root, file).startsWith("..")) process.exit(0);

const biome = new Set([".ts", ".tsx", ".mts", ".cts", ".js", ".jsx", ".mjs", ".cjs", ".json", ".jsonc", ".css"]);
if (biome.has(extname(file))) {
  const env = { ...process.env, PATH: `${join(root, "node_modules", ".bin")}${delimiter}${process.env.PATH}` };
  const args = ["check", "--write", "--no-errors-on-unmatched", "--files-ignore-unknown=true", file];
  spawnSync("biome", args, { cwd: root, env, stdio: "ignore" });
}
