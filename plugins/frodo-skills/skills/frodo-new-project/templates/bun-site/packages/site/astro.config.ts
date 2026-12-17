import react from "@astrojs/react";
import { defineConfig } from "astro/config";

// A fully static site: `astro build` writes plain files to dist/ that any static host can serve.
// React renders the components at build time; a component marked `client:load` (or another
// `client:` directive) also runs in the browser. Set `site` once the public address is known.
export default defineConfig({
  output: "static",
  trailingSlash: "always",
  integrations: [react()],
  server: { port: 4321, host: "127.0.0.1" },
});
