import type { WindowCalls } from "%%scope%%/client";
import { createContext, useContext } from "react";

const WindowContext = createContext<WindowCalls | undefined>(undefined);

export const WindowProvider = WindowContext.Provider;

/** The Tauri window's calls, or undefined in the browser's preview. */
export function useAppWindow(): WindowCalls | undefined {
  return useContext(WindowContext);
}
