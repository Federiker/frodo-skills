// Run by content.ts, with Node.
import { fileURLToPath } from "node:url";

import { sync } from "astro";

const root = fileURLToPath(new URL("../..", import.meta.url));
await sync({ root, cacheDir: fileURLToPath(new URL("../../.astro/", import.meta.url)), logLevel: "error" });
