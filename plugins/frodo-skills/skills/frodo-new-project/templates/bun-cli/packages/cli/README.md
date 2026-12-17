# %%scope%%/cli

The `%%name%%` command-line program. `src/main.ts` only wires the process to
`src/run.ts`, which holds the behaviour and is tested.

- `mise run cli -- <arguments>` runs it from its sources.
- `bun run --filter %%scope%%/cli build` compiles a standalone program into
  `packages/cli/bin/` (not in Git).
