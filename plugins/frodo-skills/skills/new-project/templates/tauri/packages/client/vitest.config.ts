import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Tauri's IPC mocks need a window.
    environment: "happy-dom",
    restoreMocks: true,
  },
});
