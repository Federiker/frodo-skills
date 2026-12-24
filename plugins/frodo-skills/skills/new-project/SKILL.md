---
name: new-project
description: Scaffolds a new Bun, Rust, Tauri or egui project (Python only via uv) in an empty folder; asks about the project, then generates the workspace, tooling, tests, docs, .claude setup and pm2 services, and checks that it all passes. Use when the owner asks to start, create or scaffold a new project.
argument-hint: "<what the project is>"
---

# A new project

The project, in the owner's words: $ARGUMENTS

If that is empty, ask for a short description first (plain chat, one
question) and wait.

This skill's folder (the one holding this file) has:

- `questions.md`: the questions to ask, and how answers map to the config;
- `scripts/render.ts`: renders the templates into the target folder;
- `templates/<layer>/`: the files, by layer;
- `versions.json`: the pinned versions the templates use, and
  `scripts/check-versions.ts`, which refreshes them;
- `TEMPLATES.md`: how the templates work, only for changing this skill (do
  not read it to scaffold a project).

## Rules

- **Only Bun, Rust, Tauri or egui.** Scripts are TypeScript run by Bun. Never
  Go, Java, plain Node or anything else; never Docker. If the description
  needs something else, say so and propose the closest of the four, or stop.
- **Python only when it is needed, and only through uv** (flag `python`):
  legacy Python being ported, or a library with no Bun or Rust equivalent.
  Never for scripts or tools. Ask when the description suggests it; record
  why in docs/development.md.
- **The target is the current working directory**, unless the owner names
  another folder. It must be empty apart from `.git`, `.claude` and `tmp`:
  otherwise stop, say what is there, and ask. Never delete, move or
  overwrite anything in it; the renderer refuses to as well.
- Long-running local services (databases, fakes of external services, dev
  servers) run under **pm2**, started and stopped with Bun scripts in the
  root `package.json` (`bun run dev:start`, `dev:stop`, `dev:restart`,
  `dev:status`, `dev:logs`). Prefer a local fake to a real account for
  anything external: AWS, sign-in, third-party APIs, model APIs.
- Never push, create a remote repository or publish anything unless the owner
  asks for it in this session.
- **Subagents on simple tasks run on Sonnet** (`model: "sonnet"`): reading or
  searching widely, a focused slice, running and reading the checks. Design
  and decisions stay with you, on the session's model.
- Do not loosen a lint, a check or the coverage threshold (`coverage`, 80%
  unless the owner chose another) to make the scaffold pass; fix the code.
  Ask if a check cannot reasonably pass.

## 1. Understand, then ask

Read the description and `questions.md`. Work out every answer the
description already gives, then ask the rest with the interactive question
tool (AskUserQuestion): at most four questions per call, concrete options
with the recommended one first (marked "(Recommended)"), each option saying
what it changes. Usually two rounds: the project's shape, then its
conventions; then a short third round about the project itself (its first
feature, its data, what it talks to) when the description leaves real doubts.
Never ask what the description already answers, but do confirm the kind and
the name.

## 2. Show the plan and get the go-ahead

Show, briefly:

- kind, name, package scope (`@<name>`) and crate prefix (`<snake>_`);
- the tree of packages and crates, with a line each (the template's starters
  plus any the description needs, e.g. `packages/models`, `crates/store`);
- the database, the MCP server, the pm2 services and fakes, tracing, Python
  (and why), CI, licence, English variant, LFS;
- the first slice of real code that will replace the sample greeting.

Then one question: go ahead (and commit the result as `[init] Init`), go ahead
without committing, or change something.

## 3. Refresh the versions

One command checks every entry of `versions.json` against its registry and
updates the file (so the next project starts fresher too):

```sh
bun "<this skill's folder>/scripts/check-versions.ts" --write
```

It prints only what changed, what it could not check, and what is left to
decide (a new major of a crate the templates pin by major): mention those in
the plan rather than following them. The script keeps the templates' rules
(TypeScript on 5.x, the OpenTelemetry API in sdk-trace's peer range, Python
one minor behind the newest); a port that needs an older Python sets
`pythonMinor` in the config's `versions`. Without network access, keep the
file as it is and say so.

## 4. Render

Write the config to `tmp/scaffold.json` in the target (it stays there, out of
Git, as a record), then run from the target:

```sh
bun "<this skill's folder>/scripts/render.ts" . tmp/scaffold.json
```

```json
{
  "kind": "tauri",
  "flags": ["e2e", "github", "lfs", "private"],
  "vars": {
    "name": "quill-desk",
    "snake": "quill_desk",
    "title": "Quill Desk",
    "scope": "@quill-desk",
    "description": "A one-sentence description, for the README.",
    "license": "UNLICENSED",
    "english": "UK",
    "typosLocale": "en-gb",
    "identifier": "com.example.quill-desk"
  }
}
```

`questions.md` lists every flag and variable. `versions` may override
`versions.json` entries for this project only. The renderer prints the flags
and layers it used; it stops without writing anything on an unknown flag, a
missing variable or a file that already exists.

## 5. Tailor

The render is a working baseline; now make it this project's:

- **Replace the sample** (`greeting` in `packages/core`, `crates/core`, the CLI,
  server, web or app starters) with the first real slice from the plan, with
  its tests, in the same style: small files, `index.ts` and `lib.rs` exports
  only, tests in `tests/unit/`, entry points (`main.*`) thin. Rename or remove
  starters the plan does not want (update the root `tsconfig.json`
  references, `package.json` dependencies, `Cargo.toml` workspace
  dependencies, `knip.jsonc`, the README and `ecosystem.config.cjs`).
- **Add the packages and crates** the plan named, following the naming
  (`@<name>/<package>`, `<snake>_<crate>`, folders without the prefix), with
  dependencies in the root catalog or `[workspace.dependencies]` first.
- **Fill every `<!-- scaffold: fill in -->`** (find them with
  `grep -rn "scaffold: fill in" .`): the README's introduction and Workspace
  section, and docs/development.md's Decisions (each answer from the
  questions as an owner decision, with today's date) and Layout.
- **TODO.md**: the next slices after the first, in Bugs, Features,
  Maintenance or Release at the priority the owner gave (Medium otherwise);
  an open question goes in the item it holds up, dated. Checks only a real
  environment can make (for Tauri, the native window and the installer) go
  in **VERIFICATION-TODO.md**, grouped under a dated heading.
- **AGENTS.md**: the project-specific conventions the questions settled
  (e.g. a UI library, the storage format, the main data model).
- **A compelling, modern look** (Tauri, egui, web): the render's look is a
  neutral baseline, not the app's. Give the app an identity of its own: a
  palette, light and dark, from the owner's colours or a considered choice
  with real contrast; an icon that is a real mark, not the template's; and a
  first screen designed, not a sample: a clear hierarchy of type and space,
  rounded surfaces with quiet depth, empty states that say what to do, motion
  only where it helps. For Tauri and web, load the frontend-design skill when
  it is there. Look at the result in both themes (egui: `mise run
  screenshots`; Tauri and web: the browser) and keep at it until it looks
  finished and of today, not like a toolkit's defaults.
- For Tauri: check the window size and title in `tauri.conf.json` (and
  `tauri.macos.conf.json`); adjust the colours in `packages/app/app-icon.svg`,
  and the accent in `src/styles/theme.css` and the window's
  `backgroundColor`, if the owner gave any. The window has no system title
  bar: the header (`src/frame/Header.tsx`) is the title bar, and the frame
  never scrolls or bounces (`src/styles/frame.css`); keep both when the
  sample screen is replaced: new screens go inside `.main`. WebView2's
  right-click menu and the browser's keys are kept out but in text fields
  (`src/frame/browserKeys.ts`): give any iframe the app shows the same
  (`keepBrowserOut(frame.contentDocument)`), and where a right click is
  expected (list items, notes, links, selected words), the app's own menu.
  VERIFICATION-TODO.md already lists the window's and the installers'
  checks; add the app's own. With `db` or `otel`, wire `crates/db` (a file
  in the app's data folder) or `crates/telemetry` into `src-tauri` when the
  first slice needs them.
- For egui: check the window's size and the app's name in
  `crates/app/src/run.rs`; adjust the colours in `crates/app/assets/icon.svg`
  (then `mise run icons`), the palette in `src/look/palette.rs` and the mark in
  `src/frame/title_bar.rs`, if the owner gave any. The title bar
  (`src/frame/`) stays; replace the sample `src/screen.rs` with the app's
  screens, each a struct with `show(&mut self, ui)`, tested with egui_kittest
  by the names of its buttons (what may have moved clicked by its node,
  `click_accesskit`; work on a thread waited for by the clock, `wait_until`).
  Long work runs on a thread of its own and sends its result back. The app
  is one instance at a time (`crates/instance`): a second start hands its
  file to the open window (`App::open`); wire that to where the app opens a
  file, and keep it unless the owner wants several windows. The crash log
  (`src/diagnostics/`) stays. `mise run screenshots` draws the interface into
  `docs/screenshots/` with no window: extend `tests/screenshots.rs` with the
  app's screens and look at the pictures. VERIFICATION-TODO.md already lists
  the window's and the installers' checks; add the app's own.
- **The other samples**, where rendered: the MCP server's `greet` tool, the
  `greetings` table and its migration, `mocks/api.json`'s routes (the
  third-party API the project really calls, with its real paths and
  shapes), `mocks/llm.json`'s rules (what the code under test asks),
  `mocks/dodo-payments.json` (keep the Dodo routes the project calls, drop
  the others), the
  site's page and `Greeter` island.
  Replace or remove them like the greeting; a removed service also leaves
  `ecosystem.config.cjs`, `.env.example` and the README.
- **Python**: fill in why it is here (docs/development.md); for a port, copy
  the legacy code into a `python/<name>` package with uv and its
  characterisation tests first, then plan the port's slices in TODO.md.

## 6. Install and check

From the target, in order (Git Bash or PowerShell both work):

```sh
git init -b main                      # only when there is no .git yet
cp .env.example .env
mise trust --yes mise.toml
mise install
rustup toolchain install              # rust, tauri and egui
bun install
uv sync                               # python
mise run db:generate                  # bun with sqlite or postgres: the first migration
bun run --filter <scope>/app icons:generate   # tauri
mise run icons                        # egui, only after changing icon.svg
mise run e2e:browser                  # e2e
lefthook install
mise run fix
mise run ci
```

`mise run fix` first: the renderer's JSON is not Biome-formatted. Fix
every failure of `mise run ci` in the generated code, then run it again until
it passes.

Keep the long output out of the conversation: send each install and check
to a file in `tmp/` and read only what matters, e.g.
`mise run ci > tmp/ci.log 2>&1; echo $?`, then `grep -nE "ERROR|error|FAIL" tmp/ci.log`
and the lines around a hit. A failing task can also be run alone
(`mise run knip`, `mise run rust:clippy`). Never print a whole build log. A Tauri or egui project's first Rust build takes minutes: run `mise run ci`
in the background. With `fakecloud` on Windows, `mise install` builds it from
crates.io (no Windows release; about half an hour, once per machine and
version, and it needs rustup): run `mise install` in the background first and say
so, since any `mise run` installs a missing tool before it starts. A Rust
project with `postgres` runs its database tests on the embedded Postgres,
which `mise run rust:test` starts under pm2 when it is not running (stop it
at the end). On Windows, keep the project at a short path; Tauri's
build folders can pass Windows' 260-character limit.

With pm2, also start the services, check them and stop them:

```sh
bun run dev:start
bun run dev:status
bun run dev:stop
```

They return when done (`scripts/pm2.ts` starts pm2's daemon apart from
your shell); send their output to a file in `tmp/` like the checks'. Then
probe the ports: Postgres 5432,
MailDev http://127.0.0.1:1080/index.html, fakecloud
http://127.0.0.1:4566/_fakecloud/health, the OAuth issuer
http://127.0.0.1:9400/.well-known/openid-configuration, Mockoon
http://127.0.0.1:3100/health, the fake Dodo Payments API
http://127.0.0.1:3200/health, the fake LLM http://127.0.0.1:4010/health,
Jaeger http://127.0.0.1:16686/, the server's http://127.0.0.1:3000/health,
the MCP server's http://127.0.0.1:3001/health, the web's
http://127.0.0.1:5173/, the website's http://127.0.0.1:4321/. pm2 loads
each service with `require()`, so service scripts have no top-level `await`
(wrap the work in `main()`, as the templates do). Logs are in
`~/.pm2/logs/<service>-{out,error}.log`. Always `bun run dev:stop` at the end, then check that the ports are free
(the services stop on pm2's `shutdown` message; a process still listening is
an orphan to report).
pm2 comes from mise (`npm:pm2`), not `node_modules`: its daemon is shared by
every project of this user (each project's apps in its own namespace; on
Windows pm2 cannot run one daemon per project), and it keeps running from
where it was first started. The `dev:*` scripts go through `scripts/pm2.ts`,
which starts the daemon from the home folder (through PowerShell's
Start-Process on Windows, where a child keeps its parent's open handles), so
it never holds a project folder. Never `pm2 kill` or touch other namespaces. If
pm2 reports `Module not found` for `ProcessContainerFork…`, the daemon was
started from a pm2 that is gone: tell the owner what `pm2 jlist` shows and
stop it only on their yes.

## 7. Commit

When the owner said to commit: `git add --chmod=+x scripts/install.sh`, then
`git add -A`, check with `git status` that `.env`, `tmp/`, `node_modules/`,
`target/`, `dist/`, `coverage/`, `data/` and `.venv/` are not staged (and that
`bun.lock`, `Cargo.lock`, `uv.lock` and any migrations are), and commit as
`[init] Init` (the commit-msg hook checks the prefix; never skip the hooks).
Never push. With the `github` flag, offer to create the repository with
`gh repo create` (private unless the owner says otherwise) and do it only on
a yes.

## 8. Report

A short report: the tree of what was created, the decisions recorded (and
where), the checks run and their results (say plainly if any did not pass or
was skipped), how to start (`mise run …`, `bun run dev:start`, and for an MCP
server that `.mcp.json` registers it with Claude Code, which asks before its
first use), the slices left in TODO.md, and anything not verified (for Tauri and egui,
that the native window was not opened and `mise run release` not run, unless
they were; for CI, that GitHub Actions has not run yet).
