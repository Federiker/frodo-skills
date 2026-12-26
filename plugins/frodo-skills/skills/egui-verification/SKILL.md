---
name: egui-verification
description: Gives an egui (eframe) app on Windows tests that drive its real window through UI Automation, as a person and a screen reader would — typing, clicks, drags, dialogues, the clipboard, other keyboards, idle cost — plus a recorded tour, and fixes the faults they find. Also adds tests to a suite made this way. Use only when the owner starts it.
argument-hint: "[an area or a feature to cover; 'run' to run the suite and fix what it finds; empty to set it up, or to widen what is there]"
disable-model-invocation: true
---

# The real window, verified

Scope: $ARGUMENTS. Empty: set the suite up if the app has none, else widen
it. `run`: only run it, and fix what it finds.

egui_kittest tests the interface with no window. These tests are for what it
cannot reach: Windows' own input, focus, dialogues, clipboard, keyboards and
window management, UI Automation as screen readers get it, the graphics
backend, what is on disk after a real close or a kill, and the processor at
rest. They are few beside the unit tests, slow, and never in CI: they need a
person's screen. What a kittest test can check stays there.

Read [LESSONS.md](LESSONS.md) before writing or running anything: each
line there cost a failed run.

## The rules

- **The screen is the owner's.** The tests open windows and take the keyboard
  and mouse. Run them only when the owner has said they may, and agree on a
  time for a long run (overnight, with the computer unlocked; the display may
  be off). Compiling them needs no permission.
- **Nothing outside the app is touched**: not the owner's data, app data or
  credential store, no other window, no network, no sound, no other program
  or web page opened, no change of the system's settings. The clipboard is
  put back, and its contents are never printed.
- **Input goes only to the app**: checked to be in front right before each
  burst, else the test stops with an error.
- **By name, never by place.** An element that cannot be found by its name is
  a fault of the app for screen readers too: fix it there.
- **A test ends at what the owner would find**: the file read back with the
  app closed, not only what the window says.
- **A failure is the app's until shown otherwise.** Never loosen a test,
  lengthen a wait or add a retry to make a failure go away before knowing
  its cause.

## Start

- `git status`: leave changes that are not yours alone; never commit anyone
  else's.
- Read the project's rules (`AGENTS.md`, `CLAUDE.md`, the README), how the app
  starts (its `run`, where it keeps settings, logs and data, whether one runs
  at a time), its kittest tests, and `VERIFICATION-TODO.md` if there is one:
  its checks by hand are the first candidates.
- The dependencies are Windows only and for tests only: `uiautomation`,
  `windows`, `arboard`, `tempfile`. Ask before adding them if the rules say so.

## Set it up

1. **The tests' build.** A feature `window-tests` in the app's crate, off by
   default. Copy [templates/src/window_tests.rs](templates/src/window_tests.rs)
   into `src/`, behind the feature: it refuses a release build, refuses to
   start without `WINDOW_TESTS_DATA` naming a folder, and writes the window's
   handle there. In the app's start, under the feature, put **everything the
   app keeps** in that folder: eframe's `persistence_path`, settings,
   databases, logs, caches, secrets (a file store in place of the credential
   store), and the name of the single-instance lock, so that neither the
   owner's running app nor another test's is reached. Call `tell_window` where
   eframe makes the app. Check by reading the code that no path is left out.
2. **OpenGL off on Windows**, if the app draws with wgpu: LESSONS, first line.
3. **The helpers.** Copy [templates/tests/window/](templates/tests/window/)
   to the crate's `tests/window/` and fill the placeholders:
   `%%binary%%` (the program's name) in `launched.rs`; `%%maximise%%`,
   `%%minimise%%` and `%%field%%` (a text field of the first screen) in
   `words.rs`.
4. **The manifest**: the test target and the dependencies below, with the
   versions the workspace has or the latest that build together.
   `unsafe_code = "forbid"` in the lints cannot be relaxed for one file: make
   it `deny`, and each helper that calls Windows says why with `expect`.
5. **The tasks** (mise, just, or scripts, as the project has): `window`,
   `window:slow`, `window:tour`, as below.
6. Compile, lint with the feature on, then, with the owner's permission, run
   the starting tests. They must pass before any other is written.

```toml
[features]
window-tests = []

[[test]]
name = "window"
path = "tests/window/main.rs"
required-features = ["window-tests"]

[dev-dependencies]
tempfile = "3"

[target.'cfg(windows)'.dev-dependencies]
arboard = { version = "3.7", default-features = false, features = ["image-data"] }
uiautomation = "0.26"
windows = { version = "0.62", features = [
  "Foundation",
  "Graphics_Capture",
  "Graphics_DirectX",
  "Graphics_DirectX_Direct3D11",
  "Win32_Foundation",
  "Win32_Graphics_Direct3D",
  "Win32_Graphics_Direct3D11",
  "Win32_Graphics_Dxgi",
  "Win32_Graphics_Dxgi_Common",
  "Win32_Media_MediaFoundation",
  "Win32_System_Com",
  "Win32_System_Com_StructuredStorage",
  "Win32_System_Variant",
  "Win32_System_WinRT",
  "Win32_System_WinRT_Direct3D11",
  "Win32_System_WinRT_Graphics_Capture",
  "Win32_UI_Input_KeyboardAndMouse",
  "Win32_UI_WindowsAndMessaging",
] }
```

| Task | Command (all with `--ignored --test-threads=1`) |
| --- | --- |
| `window` | `cargo test -p <app> --features window-tests --test window -- --ignored --test-threads=1 --skip tour::` |
| `window:slow` | the same with `WINDOW_TESTS_PACE=person`, the tour too: a person's pace, each test recorded to `tmp/window-videos/` with its steps' times |
| `window:tour` | the slow run with the filter `tour::` alone |

`window:slow` and `window:tour` empty `tmp/window-videos/` first. Build the
programs beside the app before the tests that run them. `tmp/` is
gitignored.

| Helper | What it gives |
| --- | --- |
| `app.rs` | launch, find by kind and name, `invoke`, `select`, `toggle`, `focus`, waits (`until`, `within`) that say what the window shows when they fail |
| `input.rs`, `keyboard.rs`, `mouse.rs` | keys, typing, clicks and drags, guarded; `taken` says whether another program holds a shortcut |
| `layout.rs` | another keyboard layout for one test, keys by their place |
| `dialogue.rs` | Windows' Open, Save and folder dialogues, in any language |
| `clipboard.rs` | text and HTML, the owner's put back |
| `reading.rs` | the text as a screen reader reads it |
| `place.rs`, `cost.rs` | the window's state and rectangle; processor and memory |
| `pace.rs`, `recording/` | a person's pace; a video of the window alone, with no outside program |

## What to cover

List the app's journeys, then keep those only the real window can check.
Write the plan to `tmp/` first, by area, most harmful first:

- **Data**: typed and closed at once; killed just after typing; the file held
  by another program; read-only; a damaged file; the next start.
- **The window**: buttons, edges, title bar, Win+Up and Down, Alt+F4; place
  and size kept; a second start, a file on the command line.
- **Keys**: each shortcut that matters, also on a German, French or Polish
  layout; dead keys and AltGr; right-to-left; Alt and F10 alone.
- **Clipboard**: both ways, with what Word, a browser and Google Docs put
  there (their HTML, written by the test).
- **Dialogues**: chosen, cancelled, replaced yes and no, refused.
- **The mouse**: drags in lists, trees, boards; what no kittest drag shows.
- **Screen readers**: every control named on every screen; trees with level
  and position; text by character, word, line; the selection.
- **Other programs of the app**: exporters, helpers: finished, cancelled,
  killed.
- **Thrift**: near nothing at rest, in front and minimised; memory level over
  repeated openings; the largest realistic file.
- **The tour**: every screen shown once, recorded.

One file per area; a test's name says what is true in a sentence. A large
suite can be written by subagents on Sonnet, one area each, with this file,
LESSONS.md and the helpers as their brief; they compile and lint only their
files, and **never run the tests**: one run at a time has the screen. Shared
helpers change only in your hands.

## Run, and read what it says

- First check that nothing else is building or testing and that no process of
  a previous run is alive. Run in the background, the output in `tmp/`.
- Expect half of a new suite to fail the first time. Sort each failure from
  its last lines, the list of what the window showed, or its video, into:
  **the app** (fix it, with a unit test where one can reach it), **the test**
  (it acted faster than a person, looked for the wrong name, assumed a
  focus), or **the computer** (another program holds the shortcut, another
  window came in front). Many failures often have one cause: look for it
  before mending them one by one.
- Rerun only what failed, until none does; then the whole suite once more,
  since the helpers changed under the tests that had passed.
- A test stuck for minutes prints nothing (libtest keeps its output until it
  ends): find the wait with a debugger attached to the process, app and test
  both, before killing them.

## At the end

Run the project's whole checks. Commit the app's fixes one by one, each
apart from the tests; push only if the rules or the owner say so. Describe
the suite in the app's README or docs (how to run it, how long it takes, what
it covers). In `VERIFICATION-TODO.md`, propose which checks by hand are now
covered; remove them only if the owner agrees. Screen readers' voices, real
sound, other monitors, touchpads, installers and other programs' own
judgement stay by hand.

Then a short report: what is covered, the faults found in the app and fixed,
those left and where they are written, what this computer could not test,
and how long a run takes.
