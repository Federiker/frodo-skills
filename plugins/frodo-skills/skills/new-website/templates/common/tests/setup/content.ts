import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

/**
 * Before the tests: read the content collections into the store that `astro:content` reads while Vite serves,
 * `.astro/data-store.json`. A build keeps its store elsewhere, so without this the tests would see no entries. In a
 * process of its own, since Astro's entry does not run under Vitest's.
 */
export default function syncContent() {
  const script = fileURLToPath(new URL("./sync.mjs", import.meta.url));
  const result = spawnSync(process.execPath, [script], { stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error("The content collections could not be read (tests/setup/sync.mjs).");
}
