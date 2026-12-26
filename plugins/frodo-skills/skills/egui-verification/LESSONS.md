# Lessons

Learned on a suite of some 170 tests over a large egui 0.38 app (wgpu, own
title bar), on Windows 11. Check a line against the versions at hand before
relying on it.

## Faults the real window shows, to look for in the app

- **The app freezes for good when the keyboard's language changes**
  (Win+Space, Alt+Shift). wgpu's OpenGL backend makes a hidden window on a
  thread that never answers messages, and Windows waits for every window of
  the program. Take `Backends::GL` out of
  `wgpu_options.wgpu_setup`'s backends on Windows, unless GL alone was asked
  for. `languages.rs` guards it.
- **A wait that never ends**: work finished on another thread, or a flag
  polled in `ui`, with no `request_repaint`. egui sleeps while nothing
  happens, so "Saving…" stays until the mouse moves. A test that does not
  touch the mouse finds these.
- **The last words lost**: saves held back for a moment (a debounce) and not
  written at close, before an export, or before an archive is made.
- **Dialogues behind the window**: `rfd::FileDialog` without `set_parent`. A
  screen reader does not find them under the window either.
- **Shift read too late**: `input.modifiers` is the state at the frame's end.
  With a quick press and release in one frame, take the modifiers from the
  key event itself (`Event::Key { modifiers, .. }`).
- **The window's place**: eframe writes it only every 30 seconds and at close,
  so a window moved, maximised and closed soon after forgets the normal
  place. Near the screen's bottom, winit may move a restored window up to leave
  room for a system title bar the app does not have.
- **Ctrl+V**: egui-winit turns Ctrl+V and Ctrl+Shift+V into a paste event, but
  other combinations arrive as keys.
- **AltGr is Ctrl+Alt**: a Ctrl+Alt shortcut may steal a character on German,
  Polish or Italian keyboards. Ctrl with + and - is another key there.
- **Alt and F10 alone** may open the system menu of a window with none to
  show, and take the keyboard with it.

## egui through UI Automation

- AccessKit gives egui's widgets their name, role and patterns once a client
  asks: buttons Invoke; what stays pressed Toggle; radio buttons and tabs
  SelectionItem; sliders RangeValue. Asking for the wrong one fails with
  "no such pattern", which is not the same as "not there".
- **Ids move.** A widget's automatic id depends on those before it, so when
  something above appears, the element held is gone (0x80040201) or, worse,
  is now another. Find it, wait a frame or two, check its name, act; when it
  has gone, find it again. `act` does this. A fixed `id_salt` in the app is
  better for everyone.
- **ComboBox** offers ExpandCollapse and egui ignores it: open it with a click,
  or with the keyboard and the arrows.
- **Two things with one name** (a section and a tab, a button and the
  question's button): the first found wins. Narrow by kind, by container or
  by side of the window.
- What is scrolled away or in a closed menu is not in the tree.
- An icon glyph at the start of a text is part of its name.
- A focus set through UI Automation reaches egui a frame or two later: wait
  for the element to say it has the focus, then type. After opening a box or
  a comment, wait for its field to take the focus by itself.

## Keys and the mouse

- `uiautomation` sends the arrows, Home, End, Insert, Delete without the
  extended mark: with Num Lock on, Windows takes them for the number pad's
  and drops Shift, so nothing is selected. It also types `[`, `@` and the
  like without AltGr on a keyboard that needs it. `keyboard.rs` mends both.
- Its drag jumps and lets go at once over a short distance, which no program
  takes for a drag. `mouse.rs` presses, rests, travels in small steps, rests,
  lets go. egui starts a drag only after a few points of travel, so what is
  dragged lags by that much.
- A drag may rightly end outside the window (an edge pulled out): check that
  it begins on the window and stays on the screen, off the taskbar.
- egui's double-click is 0.3 seconds: space the clicks by less.
- Test another layout by keys' scan codes, not characters; load it with
  `KLF_NOTELLSHELL`, ask the window for it, and unload it only if the owner
  did not have it already.
- A global shortcut of another program (a graphics overlay's Alt+F10) never
  reaches any window. `taken` tries `RegisterHotKey`: when it is taken, say so
  and leave that key out.

## The window in front

- Windows refuses the foreground to a program the user is not using, above
  all after another program's window closed. Minimising and restoring the
  window through its pattern brings it back.
- The tests are not aware of the display's scale: their rectangles are in
  points, a recording is in pixels. Compare shapes, not sizes. Resizing
  through UI Automation, the system stops at the smallest size scaled twice.
- With the display off but the computer unlocked, everything works. Locked,
  input does not arrive.

## Waiting

- Wait for what is seen or written, never a fixed time, except the short
  settling of input. Wait on **the file** where the next step reads it: the
  window shows a change before it is stored.
- A test acts in milliseconds. If a person could not be that fast, wait for
  the state a person would see; if they could, the app is wrong.
- When a wait fails, print what the window shows, what has the focus and
  whether it is in front: most causes are visible there. That report must
  not itself wait, or it calls itself for ever.
- Long waits hide in a failing suite: 80 failures at 15 seconds and more is
  most of an hour. Rerun by name.

## Dialogues, clipboard, files

- Windows' file dialogues are found by their title under the app's window and
  driven by automation ids, the same in every language: the name field is
  1001 (Save), 1148 (Open) or 1152 (folder), the agreeing button 1, Cancel 2.
  Set the whole path as the value. Open is a split button when it has a menu.
- `arboard` gives an unknown error, not "not available", when there is no HTML.
- Read results with the app closed, through the app's own library or, for an
  exported file, another program (LibreOffice headless for .docx) where it is
  installed; say so when it is not.
- To hold a file as another program does, open it in the test with no sharing,
  or begin a transaction on it.

## Building and running

- The app's `.exe` is locked while one of its processes lives: a forgotten
  one makes the next build fail to link. End only processes the run started,
  by their id.
- The test program is built with the feature, the everyday app without: Cargo
  keeps both, but the last built is the one at `target/debug/<name>.exe`.
- `--test-threads=1` and `#[ignore]` both: a plain `cargo test` must never
  open a window. `cargo nextest` runs tests side by side unless told `-j 1`.
- Measure the idle cost with nothing asked of the window meanwhile: UI
  Automation's questions wake the app.
- Lint with the feature on: CI, without it, never sees these files.
