# %%title%% verification

Checks the automated tests cannot reach: a real environment (the packaged app, real files, a real service or
another program). The work itself is in [TODO.md](TODO.md).

Do not read it at the start of a task: add the checks your work needs, grouped by the work they check (a heading
with its date), and tick a check only once it was run for real; a group goes when all its checks passed.
@@if tauri

## The window and the installers (%%date%%)

- [ ] `mise run tauri:dev`: the window opens without the system title bar, in the Now font, light or dark as the
      system is; the title bar's empty room drags it, a double-click fills the screen and brings it back.
- [ ] The title bar's buttons work (on macOS, the system's own over it); Alt+F4 and Windows+Up and Down still do.
- [ ] Nothing bounces or stretches: scroll past the ends, drag past the window's edge, resize the window (no other
      shade at its edges, in light and dark; switch the system's theme while it is open).
- [ ] A second launch brings the open window forward instead of opening another.
- [ ] In the `mise run release` app, a right click shows no WebView2 menu (no Back, Reload, Print or Inspect) but in a
      text field, where it still cuts, copies and pastes; Ctrl+P, Ctrl+F, Ctrl+R and F5 do nothing.
- [ ] `mise run release`: `dist/%%name%%-<version>-x64.exe` opens the app without installing it, and
      `dist/%%name%%-<version>-x64-setup.exe` installs it for the current user; the installed app starts.
- [ ] On a Windows on ARM computer: `dist/%%name%%-<version>-arm64.exe` and `-arm64-setup.exe` do the same.
@@end
@@if egui

## The window and the installers (%%date%%)

- [ ] `mise run app:dev`: the window opens without the system title bar, with Windows 11's shadow and round corners,
      in the Now font, light or dark as the system is; the title bar's empty room drags it, a double-click fills the
      screen and brings it back.
- [ ] The title bar's buttons work; Alt+F4 and Windows+Up and Down still do; the edges and corners resize the window.
- [ ] The theme button goes round Windows' own, light and dark (switch Windows' theme while it is open); the text size
      button and Ctrl and +, - or 0 change every text; both are kept for the next run.
- [ ] Explorer and the taskbar show the app's icon, and the program's properties its version.
- [ ] With the app open and minimised, starting it again (the Start menu, `%%name%%.exe somefile.txt`) brings the
      window forward, shows the file, and opens no second window; the crash log
      (`%LOCALAPPDATA%\%%identifier%%\%%name%%.log`) says when it started and closed.
- [ ] `mise run release`: `dist/%%name%%-<version>-x64.exe` opens the app without installing it, and
      `dist/%%name%%-<version>-x64-setup.exe` installs it for the current user; the installed app starts.
- [ ] On a Windows on ARM computer: `dist/%%name%%-<version>-arm64.exe` and `-arm64-setup.exe` do the same.
@@end
@@if dodo

## The fake Dodo Payments API (%%date%%)

- [ ] Compare `mocks/dodo-payments.json`'s answers with Dodo's test mode (https://test.dodopayments.com) once
      there is a test account: the docs list the fields but show no complete example, and the error body's
      shape (`{ code, message }`) is assumed.
@@end
