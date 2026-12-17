import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { afterEach, describe, expect, it } from "vitest";

import { greet } from "../../src/commands";

afterEach(() => {
  clearMocks();
});

describe("greet", () => {
  it("sends the name and returns the native greeting", async () => {
    mockIPC((command, args) => {
      expect(command).toBe("greet");
      return `Hello, ${(args as { name: string }).name}!`;
    });
    await expect(greet("Ada")).resolves.toBe("Hello, Ada!");
  });

  it("refuses an answer of the wrong shape", async () => {
    mockIPC(() => 42);
    await expect(greet("Ada")).rejects.toThrow();
  });
});
