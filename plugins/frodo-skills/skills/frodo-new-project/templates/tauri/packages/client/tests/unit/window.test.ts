import { clearMocks, mockIPC, mockWindows } from "@tauri-apps/api/mocks";
import { afterEach, describe, expect, it, vi } from "vitest";

import { appWindow } from "../../src/window";

afterEach(() => {
  clearMocks();
  delete (globalThis as { isTauri?: boolean }).isTauri;
});

describe("appWindow", () => {
  it("is undefined in a browser", () => {
    expect(appWindow()).toBeUndefined();
  });

  it("calls the Tauri window in the app", async () => {
    // What the Tauri window sets for isTauri().
    Object.assign(globalThis, { isTauri: true });
    mockWindows("main");
    const commands: string[] = [];
    mockIPC((command) => {
      commands.push(command);
      if (command === "plugin:window|is_maximized") return true;
      if (command === "plugin:event|listen") return 1;
      return null;
    });
    const window = appWindow();
    expect(window?.frame).toBe("custom");
    await window?.minimize();
    await window?.toggleMaximize();
    await window?.close();
    await expect(window?.isMaximized()).resolves.toBe(true);
    await window?.paint("#202020");
    expect(typeof (await window?.onResized(() => {}))).toBe("function");
    expect(commands).toEqual(
      expect.arrayContaining([
        "plugin:window|minimize",
        "plugin:window|toggle_maximize",
        "plugin:window|close",
        "plugin:window|is_maximized",
        "plugin:window|set_background_color",
      ]),
    );
  });
});

describe("appWindow on macOS", () => {
  it("keeps the system's own buttons", () => {
    Object.assign(globalThis, { isTauri: true });
    mockWindows("main");
    const agent = vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 (Macintosh; Intel Mac OS X 15_0)");
    expect(appWindow()?.frame).toBe("macOverlay");
    agent.mockRestore();
  });
});
