# %%snake%%_app

The desktop app: an [egui](https://github.com/emilk/egui) window through
eframe, drawn with wgpu (Direct3D 12 on Windows, so it runs natively on arm64
too). The program is `%%name%%.exe` (`src/main.rs`, which only calls `run`);
everything else is in the library, so the tests reach it.

- `src/frame/`: the window's own title bar (the window has no system one),
  dragged by its empty room and double-clicked to maximise; the text size and
  theme buttons; the window's minimise, maximise and close, drawn as
  Windows 11 draws its own; the grips on the edges that resize it.
- `src/look/`: the palette (light and dark), the fonts (Now, bundled in
  `assets/fonts/now`, with Phosphor's icons) and egui's style from them.
- `src/settings.rs`: what is kept between runs (the theme, the text size), in
  eframe's storage: `%APPDATA%\%%identifier%%\data\app.ron`, beside the
  window's size and place.
- `src/screen.rs`: the screen under the title bar.
- `src/run.rs`: the window's options, and the start: one %%title%% at a time
  (`crates/instance`): when one is open, a second start hands it its file
  (the first argument) and ends, and the open window comes to the front
  (`src/app.rs`); then the crash log, and the window.
- `src/diagnostics/`: the crash log, `%LOCALAPPDATA%\%%identifier%%\%%name%%.log`
  (the installed app has no console): when the app starts and closes, each
  panic with its backtrace, and the frames the window could not show, once
  per kind and then once a minute at most. Past 256 KB it starts again, the
  one before kept.
- `assets/`: the icon (`icon.svg`; `mise run icons` writes `icon.ico` and
  `icon.png` from it) and `app.rc`, which `build.rs` compiles into the
  program (icon and version).

The tests (`tests/unit/`) drive the interface with
[egui_kittest](https://docs.rs/egui_kittest), by the buttons' names, with no
window. `mise run screenshots` draws it into `docs/screenshots/`.
