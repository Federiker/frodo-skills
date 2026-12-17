import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";

/**
 * The window's own buttons, for the title bar the app draws. On Windows and Linux the window has no system title bar
 * and the app draws its buttons (`frame: "custom"`); macOS keeps its own buttons over the app's title bar
 * (`frame: "macOverlay"`, src-tauri/tauri.macos.conf.json).
 */
export type WindowCalls = {
  frame: "custom" | "macOverlay";
  minimize: () => Promise<void>;
  /** Fills the screen with the window, or brings it back to its size when it already does. */
  toggleMaximize: () => Promise<void>;
  close: () => Promise<void>;
  isMaximized: () => Promise<boolean>;
  /** Calls `handler` after each change of the window's size; resolves to a function that stops listening. */
  onResized: (handler: () => void) => Promise<() => void>;
  /** Paints the window behind the page (`#rrggbb`), so a resize never shows another shade at its edges. */
  paint: (background: string) => Promise<void>;
};

/** The app's window, or undefined in a browser (the interface's preview and its end-to-end tests). */
export function appWindow(): WindowCalls | undefined {
  if (!isTauri()) return undefined;
  const current = getCurrentWebviewWindow();
  return {
    frame: /Mac/.test(navigator.userAgent) ? "macOverlay" : "custom",
    minimize: () => current.minimize(),
    toggleMaximize: () => current.toggleMaximize(),
    close: () => current.close(),
    isMaximized: () => current.isMaximized(),
    onResized: (handler) => current.onResized(() => handler()),
    paint: (background) => current.setBackgroundColor(background as `#${string}`),
  };
}
