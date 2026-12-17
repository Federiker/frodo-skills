import { useEffect } from "react";

import { useAppWindow } from "./WindowContext";

/**
 * Paints the window behind the page in the page's own background, now and whenever the system's theme changes, so a
 * resize never shows another shade at the window's edges.
 */
export function usePaintedWindow(): void {
  const window = useAppWindow();
  useEffect(() => {
    if (!window) return undefined;
    const paint = () => {
      const background = getComputedStyle(document.documentElement).getPropertyValue("--background").trim();
      if (/^#[0-9a-f]{6}$/i.test(background)) window.paint(background).catch((failure: unknown) => console.error(failure));
    };
    paint();
    const dark = matchMedia("(prefers-color-scheme: dark)");
    dark.addEventListener("change", paint);
    return () => dark.removeEventListener("change", paint);
  }, [window]);
}
