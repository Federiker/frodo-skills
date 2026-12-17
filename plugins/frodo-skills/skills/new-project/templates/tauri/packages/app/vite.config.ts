import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// The Vite server the debug app loads its interface from (devUrl in src-tauri/tauri.conf.json).
export default defineConfig({
  plugins: [react()],
  clearScreen: false,
  server: { host: "127.0.0.1", port: 1420, strictPort: true, watch: { ignored: ["**/src-tauri/**"] } },
  test: {
    environment: "happy-dom",
    setupFiles: ["./tests/setup.ts"],
    restoreMocks: true,
  },
});
