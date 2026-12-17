// Removes build outputs and caches so the next build starts fresh. Installed packages (`node_modules` itself) stay.
import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
for (const folder of ["dist", ".astro", "coverage", "node_modules/.astro", "node_modules/.vite", "node_modules/.cache"]) {
  const path = join(root, folder);
  if (!existsSync(path)) continue;
  rmSync(path, { recursive: true, force: true });
  console.log(`Removed ${folder}`);
}
