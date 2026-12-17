# %%scope%%/client

The typed connection to the native side: one function per Tauri command, each
checking the shape of its answer with Zod. The interface imports this package,
never `@tauri-apps/api` directly; its tests mock this package, and this
package's own tests mock Tauri's IPC (`@tauri-apps/api/mocks`).

`appWindow()` is the window's own buttons for the title bar the app draws
(minimize, maximize, close, and the background painted behind the page), or
undefined in a browser.
