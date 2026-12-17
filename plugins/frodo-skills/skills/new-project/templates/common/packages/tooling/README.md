# %%scope%%/tooling

Shared TypeScript settings. Keep workspace-wide compiler conventions here
rather than duplicating them in each package. Formatting and linting are
Biome's, configured in the root `biome.json`.

- `tsconfig/base.json`: strict settings every project extends; checks only.
- `tsconfig/library.json`: for packages other packages import. It emits only
  declarations, into the package's `node_modules/.cache/tsc/`, so the packages
  that reference it are checked against them and rechecked when they change.
- `tsconfig/react.json`: for React interfaces built with Vite.

Type-checking uses `tsc --build` with project references: the root
`tsconfig.json` lists every project, so `mise run typecheck` checks them all.
Build information (`*.tsbuildinfo`) stays in `node_modules/.cache/tsc` and is
not tracked.
