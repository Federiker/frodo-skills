import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Every package's tests in one run (`mise run test`); a package keeps its own config when it needs
    // its own environment, and `bun run --filter <package> test` still runs one package alone.
    projects: ["packages/*"],
    // `mise run coverage` (and CI): the packages' sources must stay at %%coverage%%% or more on every measure.
    // Entry points only wire things together and stay thin, so they are not counted.
    coverage: {
      provider: "v8",
      include: ["packages/*/src/**/*.{ts,tsx}"],
      exclude: ["packages/*/src/main.{ts,tsx}", "packages/*/src/**/*.d.ts"],
      reporter: ["text-summary", "json-summary", "html"],
      reportsDirectory: "coverage",
      thresholds: { lines: %%coverage%%, statements: %%coverage%%, functions: %%coverage%%, branches: %%coverage%% },
    },
  },
});
