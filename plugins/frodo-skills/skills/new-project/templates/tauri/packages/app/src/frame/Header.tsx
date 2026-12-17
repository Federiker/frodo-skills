import { WindowControls } from "./WindowControls";
import { useAppWindow } from "./WindowContext";

/**
 * The window's title bar (the window has no system one): dragged by its empty room, double-clicked to fill the
 * screen, with the app's own window buttons at its end (macOS keeps its own, over the bar's start). In the browser's
 * preview it says so instead.
 */
export function Header() {
  const window = useAppWindow();
  return (
    <header className="header" data-frame={window?.frame ?? "none"} data-tauri-drag-region="deep">
      <h1 className="header-title">%%title%%</h1>
      <div className="header-end">
        {!window && (
          <span className="header-preview" title="The interface in a browser, without the native commands">
            Preview
          </span>
        )}
        {window?.frame === "custom" && <WindowControls calls={window} />}
      </div>
    </header>
  );
}
