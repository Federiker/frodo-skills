# %%scope%%/app

The desktop app: a React interface on Vite (`src/`) and its native side in
Rust (`src-tauri/`, the `%%snake%%_app` crate). The interface reaches the
native commands only through `%%scope%%/client`.

The window has no system title bar: the header (`src/frame/Header.tsx`) is
the title bar, dragged by its empty room, with the window's own buttons at its
end (macOS keeps its own, `src-tauri/tauri.macos.conf.json`). The frame never
scrolls or bounces (`src/styles/frame.css`): only the screen under the title
bar scrolls, so WebView2 never stretches the page at its ends. The font is Now
(`public/fonts/now`, SIL OFL 1.1), as in jerome. One app runs at a time: a
second launch brings the open window forward (`src-tauri/src/main.rs`).

The installed app answers none of the browser's own keys, and shows WebView2's
right-click menu only in text fields (`src/frame/browserKeys.ts`; while
developing both stay, to reload and inspect). An iframe of the app's own (a
document shown in it) needs `keepBrowserOut(frame.contentDocument)` as well,
since its events do not reach the window. A right click that should do
something opens the app's own menu (at the pointer, kept inside the window,
closed by Escape, a click elsewhere or the window losing the focus), never the
browser's.

- `mise run tauri:dev` runs the app; `mise run ui:dev` only the interface, in a
  browser, without the native commands.
- `mise run tauri:build` builds the app and its installers (on Windows the
  NSIS `.exe` only, `src-tauri/tauri.windows.conf.json`); `mise run release`
  builds both for x64 and arm64 into `dist/`.
- `bun run --filter %%scope%%/app icons:generate` writes `src-tauri/icons/`
  from `app-icon.svg` (the desktop ones only).

New native commands go in `src-tauri/src/commands.rs` (registered in
`src/main.rs`, allowed in `src-tauri/capabilities/` when they use a plugin),
with a typed function in `%%scope%%/client`.
