# Project guidance

Setup and commands are in [README.md](README.md); how the code is organised,
and why, in [docs/development.md](docs/development.md); each area in
[docs/](docs/README.md).

## Roadmap (TODO.md)

- Do not read it at the start of a task; search it for the entries your task
  changes and update them before finishing.
- Sections Bugs, Features, Maintenance and Release, each by High, Medium and
  Low priority; a new item goes where the owner says, otherwise Medium.
- An item is a short list of slices; tick a slice when done and verified. When
  the whole item is built, describe it in its document under docs/ and remove
  it. A stub does not complete anything.
- Owner decisions for work not yet built live in its TODO item, dated; the docs
  describe only what is built, with no decision history.
- Add work you discover; keep other contributors' entries and open decisions.
- Checks that need a real environment (the packaged app, real files, a real
  service) go in [VERIFICATION-TODO.md](VERIFICATION-TODO.md).

## Conventions

- %%english%% English in identifiers, user-facing text and docs.
- Small, cohesive packages and files, one model per file; `index.ts`,
  `lib.rs` and `mod.rs` only export.
@@if rust
- Packages are `%%scope%%/<name>`, crates `%%snake%%_<name>`, in folders without
  the prefix. A new dependency goes in the root catalog (`package.json`) or
  `[workspace.dependencies]` (`Cargo.toml`) first; crates inherit metadata
  and lints from the workspace.
- Tests live in each package's or crate's `tests/unit/`; Rust unit tests are
  included from `src/lib.rs` with `#[path = "../tests/unit/tests.rs"]`.
@@else
- Packages are `%%scope%%/<name>`, in folders without the prefix. A new
  dependency goes in the root `package.json` catalog first.
- Tests live in each package's `tests/unit/`.
@@end
- Coverage stays at %%coverage%%% or more (CI fails below); new code comes with its
  tests. Entry points (`main.*`) only wire things together and are not
  counted.
- Report errors explicitly; never substitute empty or success-shaped values.
@@if rust
- Panics outside tests are explicit (`#[expect(clippy::expect_used, reason =
  "…")]`); tests may unwrap.
@@end
@@if tauri
- Tauri APIs stay behind `%%scope%%/client`: the interface imports the client,
  never `@tauri-apps/api`, and its tests mock the client.
- The window has no system title bar: the header is the title bar, with the
  window's own buttons (`src/frame/`), and the frame never scrolls or bounces;
  only the screen under the title bar scrolls (`src/styles/frame.css`). The
  font is Now, bundled (`public/fonts/now`).
- WebView2's own right-click menu (Back, Reload, Save as, Print, Inspect) and
  the browser's keys are kept out of the installed app
  (`src/frame/browserKeys.ts`), but in text fields, where the menu cuts and
  pastes. A same-origin iframe gets `keepBrowserOut(frame.contentDocument)`
  too: its keys and right clicks never reach the window. Where a right click
  is useful (an item in a list, a note, a link, selected words) the app opens
  its own menu at the pointer, with the actions its buttons have; every one
  is reachable from the keyboard as well (the menu key, a ⋯ button).
@@end
@@if egui
- The interface is egui (`crates/app`): `src/main.rs` only calls `run`;
  each screen is a struct with a `show(&mut self, ui)`; every colour comes
  from the palette (`src/look/palette.rs`, light and dark), every size from
  the text styles, so the theme and the text size reach everything. Long work
  (files, pictures) runs off the interface's thread and sends its result back,
  then asks for a repaint.
- The window has no system title bar: the app draws its own
  (`src/frame/`), with the window's buttons, and resize grips on its edges.
  The font is Now, bundled (`assets/fonts/now`), with Phosphor's icons
  (`egui_phosphor::regular`).
- Every button has words: an icon-only one is `widgets::icon_button`, whose
  words are its tooltip and its name for screen readers. The tests find the
  interface by those names (egui_kittest), never by position: what may have
  moved is clicked by its node (`click_accesskit`), and work on a thread is
  waited for by the clock (`wait_until` in `tests/unit/support.rs`), not by a
  count of frames.
- One %%title%% at a time (`crates/instance`): a second start hands its file
  to the open window, which comes to the front. The crash log
  (`src/diagnostics/`, `%%name%%.log` in the local folder) records starts,
  closes, panics and frames the window could not show.
@@end
@@if tauri|egui|web
- The interface looks compelling and modern, never like a toolkit's defaults
  or a placeholder: its own palette, light and dark, with real contrast; a
  clear hierarchy of type and space; rounded surfaces with quiet depth; empty
  states that say what to do; motion only where it helps. A new screen is
  looked at, in both themes, before it is done.
@@end
@@if python
- No Docker. Scripts are TypeScript run by Bun (`scripts/`); Python only for
  what Bun and Rust cannot do yet (see Python below).
@@else
- No Docker or Python. Scripts are TypeScript run by Bun (`scripts/`).
@@end
@@if pm2
- Long-running local services run under pm2 (`ecosystem.config.cjs`,
  `bun run dev:start` / `dev:stop`).
@@end
@@if fakecloud|oauth|mockoon|dodo|fakellm
- Develop and test against the local fakes (addresses in `.env.example`),
  never real accounts or paid APIs; unit tests fake the same boundary in
  process.
@@end
@@if mcp
- The MCP tools' names, descriptions and input schemas are what the model
  reads: word them for it and keep them stable. A tool's failure is a failed
  call (`isError`), not a protocol error. Over stdio, log to stderr only.
@@end
@@if db
- Schema changes are new migrations, committed with the code; a committed
  migration is never edited. Each database test gets a fresh database.
@@end
@@if otel
- No secrets or personal data in span names or attributes.
@@end
@@if tauri
- The version is set once, in the root `Cargo.toml`; the `package.json` files
  and `tauri.conf.json` carry none.
@@end
@@if rust !tauri
- The version is set once, in the root `Cargo.toml`; the `package.json` files
  carry none.
@@end
@@if !rust
- The version is set once, in the root `package.json`.
@@end
- Commit messages start with a prefix (README, "Commit messages"): one commit,
  one prefix.
@@if python

## Python

Only for what Bun and Rust cannot do yet (a port, a library with no
equivalent); docs/development.md says why, and the goal is to need it less.

- Only through uv (`uv add --package <package> <dependency>`, `uv run`,
  `uv sync`): never pip, a bare venv or a global install.
- Packages live in `python/` (a uv workspace), each with `src/` and `tests/`.
  Ruff has every rule on: turn one off only with the reason beside it.
- To port: pin the old behaviour with pytest first, write the TypeScript or
  Rust version against the same cases, then delete the Python.
@@end

## Working here

- Scratch work goes in the gitignored `tmp/`: never secrets, never a build
  input; durable findings go in the docs.
@@if pm2
- Stop what you started (`bun run dev:stop`).
@@else
- Stop what you started.
@@end
- Ask before deciding stored data, public interfaces, new dependencies (and
  their licences) or what the user sees.
- Before finishing, run the checks your change touches (`mise run ci` runs
  them all).
