// Serves the built site (dist/) on http://127.0.0.1:4322, until stopped.
import { existsSync } from "node:fs";
import { join } from "node:path";

import { serveFolder } from "./lib/server";

const dist = join(import.meta.dir, "..", "dist");
if (!existsSync(join(dist, "index.html"))) {
  console.error("Nothing is built yet: run `mise run build` first.");
  process.exit(1);
}
console.log(`The built site is on ${serveFolder(dist, 4322).url}`);
