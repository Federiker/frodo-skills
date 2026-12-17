import type { WindowCalls } from "%%scope%%/client";
import { type ReactNode, useEffect, useState } from "react";

/** The icons: thin lines on a 10-pixel grid, as Windows 11 draws its own. */
const icon = (shape: ReactNode) => (
  <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true">
    {shape}
  </svg>
);
const MINIMIZE = icon(<path d="M0 5.5h10" />);
const MAXIMIZE = icon(<rect x="0.5" y="0.5" width="9" height="9" />);
const RESTORE = icon(
  <>
    <rect x="0.5" y="2.5" width="7" height="7" />
    <path d="M2.5 2.5v-2h7v7h-2" />
  </>,
);
const CLOSE = icon(<path d="M0.5 0.5l9 9M9.5 0.5l-9 9" />);

const failed = (failure: unknown) => console.error(failure);

/** Whether the window fills the screen: read at first and again after each change of its size. */
function useMaximized(calls: WindowCalls): boolean {
  const [maximized, setMaximized] = useState(false);
  useEffect(() => {
    let gone = false;
    let stop: (() => void) | undefined;
    const read = () =>
      calls.isMaximized().then((value) => {
        if (!gone) setMaximized(value);
      }, failed);
    calls
      .onResized(() => void read())
      .then((unlisten) => {
        if (gone) unlisten();
        else stop = unlisten;
      }, failed);
    void read();
    return () => {
      gone = true;
      stop?.();
    };
  }, [calls]);
  return maximized;
}

/**
 * The window's own buttons, for the window without the system's title bar. They are not in the Tab order, as the
 * system's are not: the system's keys (Alt+F4, Windows+Up and Down) do the same.
 */
export function WindowControls({ calls }: { calls: WindowCalls }) {
  const maximized = useMaximized(calls);
  const run = (call: () => Promise<void>) => () => void call().catch(failed);
  const button = (label: string, shape: ReactNode, onClick: () => void, close = false) => (
    <button
      type="button"
      className="window-control"
      data-control={close ? "close" : undefined}
      aria-label={label}
      title={label}
      tabIndex={-1}
      onClick={onClick}
    >
      {shape}
    </button>
  );
  return (
    <div className="window-controls">
      {button("%%minimizeWord%%", MINIMIZE, run(calls.minimize))}
      {maximized
        ? button("Restore", RESTORE, run(calls.toggleMaximize))
        : button("%%maximizeWord%%", MAXIMIZE, run(calls.toggleMaximize))}
      {button("Close", CLOSE, run(calls.close), true)}
    </div>
  );
}
