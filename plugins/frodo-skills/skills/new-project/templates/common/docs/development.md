# Code organisation and tooling

How the code is organised and checked, and the owner decisions behind it.
Setup is in the [README](../README.md).

## Decisions

Owner decisions, %%date%%, when the project was set up:

%%decisions%%

## Layout

%%layout%%

## Tooling

@@if rust
- **Tools** are pinned in `mise.toml` (with `mise.lock`) and Rust in
  `rust-toolchain.toml`; `mise run <task>` runs every command (`mise tasks`
  lists them).
@@else
- **Tools** are pinned in `mise.toml` (with `mise.lock`); `mise run <task>`
  runs every command (`mise tasks` lists them).
@@end
- **Bun** is the package manager and runs every script (`scripts/`, in
  TypeScript). Dependencies are declared once, in the root `package.json`
  catalog, and taken with `catalog:`; the packages use each other with
  `workspace:*`.
- **Biome** formats and lints TypeScript, JavaScript, JSON and CSS
  (`biome.json`, 120 columns); **TypeScript** checks with `tsc --build` and
  project references; **Knip** finds unused files, exports and dependencies.
@@if rust
- **rustfmt** (120 columns) and **Clippy** (pedantic, warnings denied in CI;
  `unwrap` and `expect` only in tests) for Rust; **cargo-machete** finds unused
  crates and **cargo-deny** checks licences, bans, sources and advisories
  (`deny.toml`). Tests run with **cargo-nextest** (`.config/nextest.toml`) and
  coverage with **cargo-llvm-cov**; nextest goes on after a failure, so one
  run names every failing test. `.cargo/config.toml` links with rust-lld on
  Windows, and under coverage merges each test program's counts into a few
  files as its tests end, not a file per test (tens of gigabytes a run
  otherwise). Dependencies are built with `opt-level = 1` even in the dev
  profile (`Cargo.toml`): built once, they make the tests about three times
  faster.
@@end
- **Tests** sit in each package's or crate's `tests/`, with property tests
  for the logic (fast-check, proptest) beside the examples, and benchmarks in
  `bench/` and `benches/` (mitata, divan; `mise run bench`, not in CI).
@@if tauri
- **Tauri** builds the desktop app; on Windows the installer is NSIS's `.exe`
  only (no MSI), installed for the current user (`tauri.windows.conf.json`).
  `mise run release` (`scripts/release.ts`) builds it for x64 and arm64 and
  copies the program and its installer into `dist/`, named by version and
  architecture; it checks the Rust target and the MSVC build tools first.
  Nothing is signed.
@@end
@@if egui
- **egui** (with eframe, on wgpu: Direct3D 12 on Windows) draws the desktop
  app, with its own title bar (no system one), the Now font and Phosphor's
  icons; its tests drive it with **egui_kittest**, by name, with no window.
  One instance at a time: the first start listens on a local socket (a named
  pipe on Windows, **interprocess**; `crates/instance`), and a second hands it
  its file and ends. A crash log in the local folder
  (`%LOCALAPPDATA%\%%identifier%%\%%name%%.log`) records starts, closes,
  panics and the frames the window could not show, since the installed app
  has no console.
  `build.rs` puts the icon and the version into the program (embed-resource);
  `mise run icons` (`scripts/icons.ts`, resvg) writes the icons from
  `crates/app/assets/icon.svg`. `mise run release` (`scripts/release.ts`)
  builds it for x64 and arm64 and makes each one's NSIS installer with
  **cargo-packager** (installed for the current user), into `dist/`, named by
  version and architecture; it checks the Rust target and the MSVC build
  tools first. Nothing is signed.
@@end
@@if python
- **Python**, only through **uv**: a uv workspace in `python/`
  (`pyproject.toml`), with **Ruff** (every rule), **ty** and **pytest** at %%coverage%%%
  coverage. It is here for: <!-- scaffold: fill in -->
@@end
@@if mcp
- **MCP**: the server is on the official SDK (TypeScript v2, or rmcp for
  Rust), its tests connect a real client in memory, and `.mcp.json` registers
  it with Claude Code in this repository.
@@end
@@if site
- **Astro** for the website (`packages/site`): static pages in `.astro`, React
  components with Vitest tests, `astro check` in `mise run typecheck`.
@@end
@@if bun db
- **Drizzle** for the database (`packages/db`): the schema in TypeScript,
  migrations written by drizzle-kit and committed.
@@end
@@if rust db
- **sqlx** for the database (`crates/db`): queries checked by the tests at
  run time, migrations compiled in.
@@end
@@if otel
- **OpenTelemetry** traces, to the local Jaeger under pm2.
@@end
- **typos** checks spelling in %%english%% English (`typos.toml`) and
  **lychee** the links in the Markdown files, offline (`lychee.toml`).
- **Lefthook** runs the Git hooks (`lefthook.yml`): formatting on commit, the
  commit-message prefix, the type-check before a push.
@@if pm2
- **pm2** (from mise, so its one daemon per user outlives any project) runs
  the local services and fakes (`ecosystem.config.cjs`), each a
  Bun script in `scripts/services/`, a package or a program from mise,
  through the root `package.json` scripts. No Docker.
@@end
- **Claude Code**: `.claude/settings.json` allows the project's own commands
  and formats each file an agent edits (`scripts/claude-format.ts`).
- Coverage must stay at %%coverage%%% or more; `mise run ci` runs every check in CI's
  order.
