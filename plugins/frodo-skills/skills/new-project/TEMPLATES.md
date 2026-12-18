# The templates

For changing this skill. `scripts/render.ts` copies the layers below, in this
order, into the target; a later layer's file replaces an earlier one at the
same path.

| Layer | When | What |
| --- | --- | --- |
| `common` | always | mise, Biome, Knip, typos, lychee, Lefthook, `.gitignore`, `.gitattributes`, `.editorconfig`, `.env.example`, `.vscode`, `.claude` (settings, agent, skills), AGENTS.md, CLAUDE.md, README, TODO and VERIFICATION-TODO, docs, `scripts/` (Bun), `packages/tooling` |
| `ts` | `ts` | root Vitest config |
| `ts-core` | `bun|tauri|site` | `packages/core`, with property tests (fast-check) and a benchmark (mitata) |
| `bun-cli` | `bun cli` | `packages/cli` |
| `bun-server` | `bun server` | `packages/server` |
| `bun-web` | `bun web` | `packages/web` |
| `bun-site` | `site` | `packages/site` (Astro + React) |
| `bun-mcp` | `bun mcp` | `packages/mcp` (MCP TypeScript SDK v2) |
| `bun-db` | `bun db` | `packages/db` (Drizzle) |
| `bun-telemetry` | `bun otel` | `packages/telemetry` (OpenTelemetry) |
| `fake-llm` | `fakellm` | `packages/fake-llm`, `mocks/llm.json` |
| `rust` | `rust` | Cargo workspace (dependencies at `opt-level = 1` in the dev profile), toolchain, rustfmt, Clippy, cargo-deny, `.cargo` (coverage counts merged per test program), `.config` (nextest going on after a failure), `crates/core` (with proptest and a divan benchmark), `scripts/rust-test.ts` |
| `rust-cli` | `rust !tauri !egui cli` | `crates/cli` |
| `rust-mcp` | `rustmcp` | `crates/mcp` (rmcp) |
| `rust-db` | `rust db` | `crates/db` (sqlx) |
| `rust-postgres` | `rust postgres` | `scripts/db-up.ts` |
| `rust-telemetry` | `rust otel` | `crates/telemetry` (tracing, OpenTelemetry) |
| `tauri` | `tauri` | `packages/client` (the commands, `appWindow`), `packages/app` with `src-tauri` and its own title bar (no system one; macOS keeps its buttons, `tauri.macos.conf.json`), a frame that never scrolls or bounces, the browser's keys and WebView2's right-click menu kept out but in text fields (`browserKeys.ts`, for a frame's page too), the Now font (`public/fonts/now`, copied byte for byte), one instance at a time (a second launch brings the window forward), NSIS installers only (`tauri.windows.conf.json`), `scripts/release.ts` (`mise run release`: x64 and arm64 into `dist/`), `.vscode/tasks.json` |
| `egui` | `egui` | `crates/app`: an eframe app on wgpu with its own title bar (no system one; Windows 11 keeps its shadow and round corners), drawn window buttons, resize grips, the theme and text-size buttons and keys, the Now font (`assets/fonts/now`, copied byte for byte) with Phosphor's icons, settings kept by eframe, one instance at a time (`crates/instance`, a local socket with interprocess: a second start hands its file to the open window, which comes forward), a crash log in the local folder (`src/diagnostics/`), kittest tests (waiting by the clock, `wait_until`) and an ignored `tests/screenshots.rs`; `build.rs` and `assets/app.rc` (icon and version in the program), `assets/icon.svg` with its `icon.ico` and `icon.png` (binary, written by `scripts/icons.ts`), `scripts/release.ts` (x64 and arm64 with cargo-packager's NSIS), `.vscode/tasks.json` |
| `e2e` | `e2e` | `tests/e2e` (Playwright) |
| `pm2` | `pm2` | `ecosystem.config.cjs` (every service, fakecloud and Jaeger included), `scripts/pm2.ts` |
| `pm2-postgres` | `postgres` | `scripts/services/postgres.ts` |
| `pm2-maildev` | `maildev` | `scripts/services/maildev.ts` and its types |
| `pm2-oauth` | `oauth` | `scripts/services/oauth.ts` |
| `pm2-mockoon` | `mockoon` | `mocks/api.json` |
| `pm2-dodo` | `dodo` | `mocks/dodo-payments.json`: the Dodo Payments API's checkout, customer, portal and subscription routes, faked with Mockoon (test-mode keys only) |
| `python` | `python` | `pyproject.toml` (uv workspace), `.python-version`, `python/core` |
| `claude-mcp` | `mcp` | `.mcp.json` |
| `github` | `github` | `.github/workflows/`, `renovate.json` |

The `egui` kind sets `egui` and `rust`; it refuses `cli`, `mcp` and `e2e`.
The renderer derives some flags: `web` adds `react`; `sqlite` or `postgres`
adds `db`; a Rust (not Tauri) `mcp` adds `rustmcp`; `fakellm` adds `ts`; `site`
adds `ts` and `react`;
any service (`postgres`, `maildev`, `fakecloud`, `oauth`, `mockoon`, `dodo`,
`fakellm`, `otel`) adds `pm2`.

## Syntax

- **Paths:** a segment starting with `dot-` becomes a dotfile (`dot-gitignore`
  → `.gitignore`, `dot-claude/` → `.claude/`), so the templates never act as
  this machine's own config, Git ignore rules or Claude skills.
- **`.tmpl`:** a trailing `.tmpl` is dropped (`SKILL.md.tmpl` → `SKILL.md`):
  a skill may hold only one `SKILL.md`, or claude.ai refuses the plugin.
- **Variables:** `%%name%%` in files and paths; `%%v.bun%%` is
  `versions.json`'s `bun`. An unknown one stops the render. Binary files
  (fonts, pictures: `BINARY` in `scripts/render.ts`) are copied as they are,
  with no variables or conditions.
- **Conditions:** whole lines `@@if <condition>`, `@@else`, `@@end`, nestable.
  A condition is space-separated terms that must all hold; a term is flags
  joined by `|` (any of them), each optionally negated with `!`:
  `@@if rust !tauri cli`, `@@if postgres|maildev`.
- In JSON, end every conditional entry with a comma: the renderer drops a
  comma before a closing bracket.

## Versions

`versions.json` holds every pinned version; `scripts/check-versions.ts` refreshes it
(`--write`). A new entry needs its source added to the script's `SOURCES`.

## Checking a change

Render each kind into a short path (Windows' 260-character limit) and run its
checks, e.g. with configs like those in SKILL.md:

```sh
bun scripts/render.ts C:/Temp/t-bun bun.json
cd C:/Temp/t-bun && git init -b main && cp .env.example .env && mise trust --yes mise.toml && mise install && bun install && mise run fix && mise run ci
```

For Tauri, also `rustup toolchain install`, `bun run --filter <scope>/app
icons:generate` and `mise run e2e:browser` before `mise run ci`. For egui,
`rustup toolchain install` (its icons are already in the template; after
changing `icon.svg`, `mise run icons` writes them again, and the template's
copies are replaced from a render).

The coverage threshold is the `coverage` variable (80 by default), written
wherever a template states or checks it: `%%coverage%%%` reads "80%".
