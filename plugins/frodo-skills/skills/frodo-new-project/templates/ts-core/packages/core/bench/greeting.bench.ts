// Benchmarks (`mise run bench`, not part of CI): run with Bun, compared by hand between commits.
// Name each benchmark after what it measures; keep the inputs realistic.
import { bench, run } from "mitata";

import { greeting } from "../src/greeting";

bench("greeting, a short name", () => greeting("  Ada "));
bench("greeting, a long name", () => greeting(`  ${"Ada ".repeat(250)} `));

await run();
