# %%title%%

%%description%%

%%intro%%

What is built, how it behaves and what was decided are in
[docs/](docs/README.md); remaining work is in [TODO.md](TODO.md).

## Requirements

@@if lfs
- Git with Git LFS (binary assets)
@@else
- Git
@@end
- [mise](https://mise.jdx.dev) for the pinned tools ([mise.toml](mise.toml))
@@if rust
- [rustup](https://rustup.rs) for Rust %%v.rust%% ([rust-toolchain.toml](rust-toolchain.toml))
@@end
@@if fakecloud
- On Windows, rustup as well: fakecloud has no Windows release, so mise
  builds it (once, about half an hour)
@@end
@@if tauri
- Tauri platform prerequisites:
  - Windows: Microsoft C++ Build Tools, Windows SDK and WebView2
  - macOS: Xcode command-line tools
  - Linux: the Tauri/WebKitGTK development libraries for your distribution
- For `mise run release`'s arm64 build (Windows on ARM), on Windows: Visual
  Studio's ARM64 build tools, the component "MSVC Build Tools for
  ARM64/ARM64EC" (Visual Studio 2026) or "MSVC v143 - VS 2022 C++
  ARM64/ARM64EC build tools" (Visual Studio 2022); the task adds the Rust
  target `aarch64-pc-windows-msvc` itself when missing
@@end
@@if egui
- On Windows: Visual Studio's (or its Build Tools') MSVC C++ build tools and
  the Windows SDK (Rust's linker, and the resource compiler that puts the icon
  in the program)
- For `mise run release`'s arm64 build (Windows on ARM): Visual Studio's ARM64
  build tools, the component "MSVC Build Tools for ARM64/ARM64EC" (Visual
  Studio 2026) or "MSVC v143 - VS 2022 C++ ARM64/ARM64EC build tools" (Visual
  Studio 2022); the task adds the Rust target `aarch64-pc-windows-msvc` itself
  when missing. cargo-packager fetches NSIS itself the first time
@@end

The install scripts below install mise
@@if rust
and rustup
@@end
when missing.
@@if python
Python and its packages come through uv, which mise installs.
@@end

## Develop

Set up a machine once (again after the pinned tools change):

```sh
scripts/install.sh      # macOS and Linux
scripts\install.bat     # Windows (uses winget); from Git Bash, scripts/install.sh runs it
```

@@if python
They install the tools in `mise.toml`, the Bun and Python packages and the Git hooks, and
@@else
They install the tools in `mise.toml`, the Bun packages and the Git hooks, and
@@end
copy [.env.example](.env.example) to `.env` (local settings, not in Git; mise
reads it). Then:

```sh
@@if tauri
mise run tauri:dev
@@end
@@if egui
mise run app:dev
@@end
@@if pm2
bun run dev:start
@@end
@@if bun cli
mise run cli -- --help
@@end
@@if rust !tauri cli
mise run cli -- --help
@@end
@@if !tauri !egui !pm2 !cli
mise run test
@@end
```
@@if pm2

### Local services

The long-running local services run under [pm2](https://pm2.keymetrics.io),
declared in [ecosystem.config.cjs](ecosystem.config.cjs); each is a small Bun
script in `scripts/services/`, a package, or a program pinned in `mise.toml`.
No Docker.

| Command | Purpose |
| --- | --- |
| `bun run dev:start` | Start every service (`mise run dev` does the same) |
| `bun run dev:stop` | Stop them and remove them from pm2 |
| `bun run dev:restart` | Restart them |
| `bun run dev:status` | List them, with their state, memory and restarts |
| `bun run dev:logs` | Follow their logs |

@@if postgres
- **postgres**: an embedded Postgres on port 5432 (`DATABASE_URL` in
  `.env.example`), its data in `data/pgdata/` (not in Git).
@@end
@@if maildev
- **maildev**: a mail catcher, SMTP on port 1025 and its web interface on
  http://127.0.0.1:1080.
@@end
@@if fakecloud
- **fakecloud**: a local AWS (S3, DynamoDB, SQS, SNS, SES, Cognito and more)
  on http://127.0.0.1:4566; AWS SDKs reach it through `AWS_ENDPOINT_URL` in
  `.env.example`. Services that need containers (Lambda, ECS, RDS) serve
  metadata only.
@@end
@@if oauth
- **oauth**: a mock OAuth 2.1 / OpenID Connect issuer on
  http://127.0.0.1:9400, signing in at once with no login page, with dynamic
  client registration for MCP clients.
@@end
@@if mockoon
- **mock-api**: fake third-party HTTP APIs on http://127.0.0.1:3100, from
  [mocks/api.json](mocks/api.json) (Mockoon; its desktop app edits the file).
@@end
@@if dodo
- **dodo-payments**: a fake of the Dodo Payments API on
  http://127.0.0.1:3200 (checkout sessions, customers, the customer portal,
  subscriptions; test-mode keys only), from
  [mocks/dodo-payments.json](mocks/dodo-payments.json) (Mockoon).
@@end
@@if fakellm
- **fake-llm**: a fake model API (Anthropic Messages and OpenAI Chat
  Completions) on http://127.0.0.1:4010, answering from
  [mocks/llm.json](mocks/llm.json).
@@end
@@if otel
- **jaeger**: the trace viewer on http://127.0.0.1:16686, receiving
  OpenTelemetry on ports 4317 and 4318.
@@end
@@if bun mcp
- **mcp**: the MCP server over Streamable HTTP on http://127.0.0.1:3001/mcp.
@@end
@@if bun server
- **server**: the server (`packages/server`), restarted when its sources
  change.
@@end
@@if bun web
- **web**: the web interface's Vite server (`packages/web`).
@@end
@@if site
- **site**: the website's Astro dev server on http://127.0.0.1:4321
  (`packages/site`).
@@end
@@end

### Local scratch data

Use the root `tmp/` folder for local tool downloads, temporary scripts and
research results. Git and Biome ignore the whole folder; create task-specific
subfolders as needed. It is disposable, never a required build input, and
must never contain credentials. Keep durable decisions in tracked
documentation.

### Commands

The commands are [mise](https://mise.jdx.dev) tasks in [mise.toml](mise.toml)
(`mise tasks` lists them); arguments go after the task's name. Each package
keeps its own scripts in its `package.json` (`bun run --filter <package> <script>`).

| Command | Purpose |
| --- | --- |
@@if tauri
| `mise run tauri:dev` | Run the desktop app |
| `mise run ui:dev` | Run the Vite interface only, in a browser (no native commands) |
| `mise run tauri:build` | Build the desktop app and its installers (on Windows the NSIS `.exe` only, installed for the current user) |
| `mise run release` | Build the program and its installer for Windows x64 and arm64 into `dist/`, as `%%name%%-<version>-<arch>.exe` and `%%name%%-<version>-<arch>-setup.exe` (`-- --x64` or `-- --arm64` for one); unsigned |
@@end
@@if egui
| `mise run app:dev` | Build and run the desktop app (a debug build) |
| `mise run icons` | Write the app's `icon.ico` and `icon.png` from `crates/app/assets/icon.svg` |
| `mise run screenshots` | Draw the interface into `docs/screenshots/`, with no window (not part of CI) |
| `mise run release` | Build the program and its installer for Windows x64 and arm64 into `dist/`, as `%%name%%-<version>-<arch>.exe` and `%%name%%-<version>-<arch>-setup.exe` (`-- --x64` or `-- --arm64` for one); unsigned |
@@end
@@if bun web
| `mise run web:dev` | Run the web interface's Vite server |
@@end
@@if site
| `mise run site:dev` / `mise run site:build` | Run the website's Astro dev server / type-check and build it to `packages/site/dist` |
@@end
@@if bun server
| `mise run server:dev` | Run the server, restarted when its sources change |
@@end
@@if bun cli
| `mise run cli` | Run the command-line program from its sources |
@@end
@@if rust !tauri cli
| `mise run cli` | Run the command-line program |
@@end
@@if mcp
| `mise run mcp` | Run the MCP server over stdio |
| `mise run mcp:inspect` | Open the MCP Inspector on the MCP server, to call its tools by hand |
@@end
@@if bun db
| `mise run db:generate` / `mise run db:migrate` | Write a migration from the schema changes / apply the pending ones to `DATABASE_URL` |
@@end
@@if rust postgres
| `mise run db:up` | Start the embedded Postgres unless it is running (the Rust tests do it themselves) |
@@end
| `mise run build` | Build everything |
| `mise run typecheck` | Type-check every TypeScript project (`tsc --build`) |
| `mise run lint` | Lint with Biome ([biome.json](biome.json)) |
| `mise run format` / `mise run format:check` | Format / check the formatting of TypeScript, JavaScript, JSON and CSS |
| `mise run check` | Formatting and lint rules together, without writing, as CI runs them |
@@if rust
| `mise run fix` | Format and apply the safe fixes: Biome, then `cargo fmt` |
@@else
| `mise run fix` | Format and apply Biome's safe fixes |
@@end
@@if ts
| `mise run test` | Run the TypeScript tests |
| `mise run coverage` | The same tests with coverage; fails below %%coverage%%% on any measure (report in `coverage/`) |
@@end
@@if e2e
| `mise run test:e2e` | Run the Playwright tests in `tests/e2e` (install the browser once with `mise run e2e:browser`) |
@@end
@@if rust
| `mise run rust:check` | Check the Rust workspace |
| `mise run rust:test` | Run the Rust tests (with cargo-nextest when installed, else `cargo test`) |
| `mise run rust:coverage` | The Rust tests with coverage; fails below %%coverage%%% of lines or regions |
| `mise run rust:fmt` | Check the Rust formatting |
| `mise run rust:clippy` / `mise run rust:machete` / `mise run rust:deny` | Clippy with warnings denied / unused Rust dependencies / cargo-deny's licences, bans and sources ([deny.toml](deny.toml)) |
@@end
@@if python
| `mise run py:test` / `mise run py:coverage` | The Python tests / with coverage, failing below %%coverage%%% |
| `mise run py:lint` / `mise run py:format` / `mise run py:typecheck` | Ruff's lint rules / Ruff's formatting / ty |
@@end
| `mise run bench` | Every benchmark (not part of CI) |
| `mise run knip` | Unused files, exports and dependencies, and import cycles ([knip.jsonc](knip.jsonc)) |
| `mise run spell` | Spelling in code and docs, with typos ([typos.toml](typos.toml)) |
| `mise run links` | The links in the Markdown files, offline, with lychee ([lychee.toml](lychee.toml)) |
@@if rust
| `mise run audit` | Knip, `bun audit`, cargo-machete and cargo-deny with advisories (`-- --js` or `-- --rust` for one side) |
| `mise run clean` | Remove build outputs and caches (`-- --js` or `-- --rust` for one side; installed packages stay) |
@@else
| `mise run audit` | Knip and `bun audit` |
| `mise run clean` | Remove build outputs and caches (installed packages stay) |
@@end
| `mise run ci` | Every check CI runs, in its order |

## Workspace

%%layout%%

## Git conventions

[.gitattributes](.gitattributes) normalises text to LF, with CRLF for Windows
batch/command scripts.
@@if lfs
Binary artwork, fonts, archives and native tools use Git LFS; the install
scripts set it up after cloning.
@@end

### Hooks

[Lefthook](lefthook.yml) runs three hooks, installed by the install scripts:

- **before a commit**, Biome
@@if rust
  and rustfmt
@@end
@@if python
  and Ruff
@@end
  format the staged files and stage the result;
- **on the commit message**, the first line must start with a prefix below;
- **before a push**, the type-check (`mise run typecheck`).

`git commit --no-verify` skips them; CI runs the same checks anyway.

### Commit messages

The first line is `[prefix] What changed`, in the imperative, for example
`[fix] Keep the caret after undo`. One commit, one prefix: when a change is two
kinds of work, it is usually two commits. Git's own `Merge`, `Revert` and
`fixup!` messages are accepted as they are.

| Prefix | For |
| --- | --- |
| `[add]` | Something new: a feature, a command; its tests and docs come with it |
| `[fix]` | A bug fixed |
| `[remove]` | A feature, file or dead code taken out |
| `[refactor]` | Code reorganised with the same behaviour |
| `[rename]` | Files, packages or identifiers renamed or moved, nothing else |
| `[perf]` | Faster or smaller, same behaviour; its measurements in the message |
| `[look]` | Visual only: styles, icons, layout |
| `[docs]` | Documentation only |
| `[test]` | Tests only |
| `[fmt]` | Formatting only (large ones go in `.git-blame-ignore-revs`) |
| `[build]` | Tooling, scripts, CI and configuration |
| `[deps]` | Dependency updates |
| `[security]` | A fix for a vulnerability or an advisory |
| `[release]` | Version numbers and release notes |
| `[revert]` | Undoing an earlier commit by hand |
| `[init]` | The repository's first commit |
