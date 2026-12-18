# The questions, and the config they set

Ask only what the description leaves open. Recommended option first. At most
four questions per AskUserQuestion call, and at most four options per
question: split a long list (the services) over two questions.

## Round 1: the project's shape

1. **Kind** (`kind`). Recommend from the description:
   - **Tauri** — a desktop app: React interface, Rust native side
     (`packages/app` with `src-tauri`, `packages/client`, `packages/core`,
     `crates/core`).
   - **Bun** — TypeScript: a CLI, an HTTP server, a web interface, or several.
   - **egui** — a desktop app in Rust alone: an egui window (eframe on wgpu)
     with its own title bar, the Now font, the theme and text-size buttons and
     x64 and arm64 NSIS installers, like Tauri's, but no web view and no
     TypeScript in the app (`crates/app`, `crates/core`). Recommend it when
     the owner names egui, or wants a light native app whose interface is
     mostly drawing (pictures, canvases) rather than pages of text.
   - **Rust** — a CLI or a library, with Bun only for the scripts.
2. **Name** (`name`, `snake`, `title`, `scope`). Offer two or three short
   kebab-case names drawn from the description. From the chosen one:
   `name` = `quill-desk`, `snake` = `quill_desk`, `title` = `Quill Desk`,
   `scope` = `@quill-desk`.
3. **What it consists of** (multi-select; flags):
   - Bun: `cli` (a command-line program, compiled with `bun build --compile`),
     `server` (an HTTP server on `Bun.serve`), `web` (a React + Vite
     interface), `site` (a static Astro website with React components:
     `packages/site`), `mcp` (an MCP server: `packages/mcp` on the official
     TypeScript SDK v2, over stdio and Streamable HTTP). At least one.
   - Rust: `cli` (a binary on top of `crates/core`), `mcp` (an MCP server:
     `crates/mcp` on rmcp, over stdio), `site` (its website, as for Bun); with
     none, a library only.
   - Tauri: `site` (the app's website, beside it), or nothing (no `mcp`).
   - egui: `site` (the app's website, beside it), or nothing (no `mcp`, no
     `cli`).
   - `web` is an app in the browser (React + Vite, all client-side); `site` is
     pages (Astro, static HTML with React islands): a landing page, docs, a
     blog. Recommend `site` when the description talks about pages or a site.
4. **Data** (flag `sqlite` or `postgres`, or none):
   - SQLite: a file, no service. Bun: `packages/db` with Drizzle on libSQL,
     tests in memory. Rust and Tauri: `crates/db` with sqlx, tests in memory.
     Recommend it for a CLI, a desktop app or a single-user tool. (egui: the
     settings need none; eframe keeps them.)
   - Postgres: the embedded Postgres under pm2 (data in `data/pgdata`). Bun:
     Drizzle on postgres.js, tests on PGlite (no server). Rust: sqlx, each
     test on a fresh database on the embedded Postgres, started by the tests
     when needed. Recommend it for a server with many users.
   - None: files, a remote API, or decided later.
5. **Fakes of external services**, under pm2 (multi-select; ask when the
   description talks to any of these, and always for an MCP server):
   `fakecloud` (a local AWS: S3, DynamoDB, SQS, SES, Cognito… on 4566; on
   Windows mise builds it from crates.io once, about half an hour), `oauth`
   (a mock OAuth 2.1 / OIDC issuer with dynamic client registration, for an
   MCP server's or app's sign-in), `mockoon` (fake third-party HTTP APIs
   from `mocks/api.json`), `dodo` (a fake of the Dodo Payments API on 3200,
   from `mocks/dodo-payments.json`, for subscriptions or payments through
   Dodo; recommend it whenever the description names Dodo Payments),
   `fakellm` (a fake Anthropic / OpenAI API from `mocks/llm.json`, for code
   that calls a model).
6. **Developer services** (multi-select): `maildev` (a mail catcher, for
   code that sends email), `otel` (OpenTelemetry traces from the server, the
   MCP server or the Rust binaries, viewed in a local Jaeger on 16686).

Any service flag turns on `pm2`; turn it on yourself for a Bun `server`,
`web`, `site` or `mcp` too (their dev servers then run under pm2). Tauri's Vite
server is started by `tauri dev` itself, so a Tauri project needs pm2 only
for real services.

7. **Python** (flag `python`; ask only when the description mentions Python,
   legacy code to port, or a library only Python has): a uv workspace in
   `python/` with Ruff, ty and pytest. Ask what it is for, to record.

## Round 2: conventions

8. **English** (`english`, `typosLocale`): UK (`"UK"`, `"en-gb"`) or US
   (`"US"`, `"en-us"`). Recommend UK.
9. **Licence** (`license`, flag `private`):
   - Private, undecided (Recommended): `"UNLICENSED"` with `private`
     (`publish = false`, cargo-deny skips our crates).
   - MIT: `"MIT"`; MIT or Apache-2.0: `"MIT OR Apache-2.0"`. Keep `private`
     unless the crates will be published to crates.io.
10. **GitHub** (flag `github`): Actions checks on every push and pull request,
   weekly advisories and a Renovate config (Recommended), or none.
11. **Git LFS for binary files** (flag `lfs`): recommend yes for Tauri (icons)
   and for projects with assets, no otherwise.
12. For a web interface or Tauri, **Playwright end-to-end tests** (flag `e2e`):
   a smoke test that the interface opens. Recommend yes. (egui needs none: its
   interface tests run with egui_kittest in `mise run rust:test`.)
13. For Tauri and egui, the **identifier** (`identifier`): a reverse domain
    name and the project's name, `<prefix>.<name>`, such as
    `com.example.quill-desk`. Ask for the prefix (the owner's domain,
    reversed): offer first the one the owner's other projects use (look at
    `identifier` in their sibling folders' `tauri.conf.json` or
    `crates/app/Cargo.toml`), then `com.<their handle>`, and say that it is
    hard to change once the app is installed: it names the folders of its
    settings and data (`%APPDATA%\<identifier>`, `%LOCALAPPDATA%\<identifier>`)
    and the installed app. Letters, digits, dots and dashes only.
14. **Coverage** (`coverage`): 80% unless the owner asks for another; ask only
    then, offering a number (70 when they say "relax it a little").

## Round 3: the project itself (only what is unclear)

- The first slice to build, which replaces the sample greeting.
- The main data: its first table or model (it replaces the sample
  `greetings`).
- For an MCP server: its first tools (names, what they take and return),
  whether it needs sign-in (then `oauth`), and the hosts it targets.
- For `mockoon`: the third-party API to fake (its routes, from its docs).
- For `dodo`: what is sold (subscriptions, one-off payments, both) and what
  premium unlocks; the fake already answers Dodo's checkout, customer,
  portal and subscription routes.
- External services or APIs it talks to, and their credentials (only names in
  `.env.example`, never values).
- For React: plain CSS (Recommended to start) or a component library the
  owner names.
- For Tauri: the target platforms, and any plugins (dialog, filesystem,
  opener…) it will need.
- Anything already decided that should go in docs/development.md.

## Every flag

| Flag | Set by | What it adds |
| --- | --- | --- |
| `bun`, `ts` | kind `bun` | TypeScript workspace, Vitest, `packages/core` |
| `rust` | kind `rust` or `tauri` | Cargo workspace, `crates/core`, Clippy, nextest, llvm-cov, cargo-deny, cargo-machete, `.cargo/`, `.config/` |
| `tauri`, `react`, `client` | kind `tauri` | `packages/app` (React + `src-tauri`), `packages/client` |
| `egui` | kind `egui` (with `rust`) | `crates/app` (eframe and egui, its own title bar, Now, the theme and text-size buttons, kittest tests), `scripts/icons.ts` and `scripts/release.ts` (cargo-packager's NSIS), the `app:dev`, `icons`, `screenshots` and `release` tasks |
| `cli` | question 3 | `packages/cli` (Bun) or `crates/cli` (Rust) |
| `server` | question 3, Bun | `packages/server` |
| `web` | question 3, Bun | `packages/web` (React + Vite); implies `react` |
| `site` | question 3, any kind | `packages/site` (Astro + React), the `site:*` tasks, `astro check` in the typecheck; sets `ts` and `react` (and `packages/core` in a Rust project) |
| `mcp` | question 3, Bun or Rust | `packages/mcp` or `crates/mcp`, `.mcp.json`, the MCP Inspector (`mise run mcp:inspect`); Rust sets `rustmcp` |
| `sqlite` | question 4 | `packages/db` (Drizzle, libSQL) or `crates/db` (sqlx); sets `db` |
| `postgres` | question 4 | `scripts/services/postgres.ts`, `DATABASE_URL`, and `packages/db` (Drizzle, PGlite in tests) or `crates/db` (sqlx, `scripts/db-up.ts`); sets `db` |
| `fakecloud` | question 5 | fakecloud in `mise.toml` and pm2, `AWS_*` |
| `oauth` | question 5 | `scripts/services/oauth.ts`, `OAUTH_ISSUER` |
| `mockoon` | question 5 | `mocks/api.json`, the `mock:api` script, `MOCK_API_URL` |
| `dodo` | question 5 | `mocks/dodo-payments.json` (Mockoon), the `mock:dodo` script, `DODO_PAYMENTS_URL` and `DODO_PAYMENTS_API_KEY` |
| `fakellm` | question 5 | `packages/fake-llm`, `mocks/llm.json`, `FAKE_LLM_URL`; sets `ts` (also in a Rust project) |
| `maildev` | question 6 | `scripts/services/maildev.ts`, `SMTP_*` |
| `otel` | question 6 | Jaeger in `mise.toml` and pm2, `packages/telemetry` (Bun) and `crates/telemetry` (Rust), `OTEL_EXPORTER_OTLP_ENDPOINT` |
| `pm2` | any service, or Bun `server`, `web`, `mcp` | `ecosystem.config.cjs`, the `dev:*` scripts, pm2 |
| `python` | question 7 | `pyproject.toml` (uv workspace), `python/core`, uv in `mise.toml`, the `py:*` tasks |
| `private` | question 9 | `publish = false`, cargo-deny skips our crates |
| `github` | question 10 | `.github/workflows/`, `renovate.json` |
| `lfs` | question 11 | LFS rules in `.gitattributes`, LFS in the install scripts and CI |
| `e2e` | question 12 | `tests/e2e` (Playwright) |

`db` and `rustmcp` are derived; the renderer refuses them in the config.

## Ports

| Port | What |
| --- | --- |
| 1025, 1080 | MailDev: SMTP, web interface |
| 1420 | Tauri's Vite server |
| 3000 | the Bun server |
| 3001 | the MCP server over HTTP |
| 3100 | Mockoon |
| 3200 | the fake Dodo Payments API (Mockoon) |
| 4321 | the website (Astro) |
| 4010 | the fake LLM |
| 4317, 4318, 16686 | Jaeger: OTLP gRPC, OTLP HTTP, interface |
| 4566 | fakecloud |
| 5173 | the Bun web interface (Vite) |
| 5432 | the embedded Postgres |
| 9400 | the mock OAuth issuer |

## Every variable

| Variable | Example | Needed |
| --- | --- | --- |
| `name` | `quill-desk` | always |
| `snake` | `quill_desk` | always |
| `title` | `Quill Desk` | always |
| `scope` | `@quill-desk` | always |
| `description` | one sentence | always |
| `license` | `UNLICENSED` | always |
| `english` | `UK` | always |
| `typosLocale` | `en-gb` | always |
| `identifier` | `com.example.quill-desk` | Tauri and egui |
| `coverage` | `80` | optional: the tests' threshold in percent, on every measure (80) |
| `intro`, `layout`, `decisions` | Markdown | optional: left as `<!-- scaffold: fill in -->` to write after rendering |
| `htmlLang` | `en-GB` | optional: from `english` |
| `minimizeWord`, `maximizeWord` | `Minimise` | optional: from `english` (the window buttons' labels) |
| `windowsLanguage` | `0809` | optional: from `english` (the egui program's version information) |
| `date`, `year` | `28 October 2026` | optional: today |
