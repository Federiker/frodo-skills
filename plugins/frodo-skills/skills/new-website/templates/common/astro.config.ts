@@if react
import react from "@astrojs/react";
@@end
import sitemap from "@astrojs/sitemap";
import { defineConfig } from "astro/config";

import { SITE_URL } from "./src/site";

// A fully static site: `astro build` writes plain files to dist/ that any static host can serve.
export default defineConfig({
  site: process.env.SITE_URL || SITE_URL,
  output: "static",
  trailingSlash: "always",
  server: { port: 4321, host: "127.0.0.1" },
  devToolbar: { enabled: false },
  // A page is fetched when the pointer rests on its link, so it opens at once.
  prefetch: { prefetchAll: true, defaultStrategy: "hover" },
  // Highlighting would need inline styles, which the content security policy below forbids.
  markdown: { syntaxHighlight: false },
  // The browser loads only what the site itself serves. (Astro adds the hashes of its own scripts and styles.)
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
@@if analytics
        "connect-src 'self' %%analyticsConnect%%",
@@end
      ],
@@if analytics
      scriptDirective: { resources: ["'self'", new URL("%%analyticsScript%%").origin] },
@@end
    },
  },
@@if react
  integrations: [react(), sitemap()],
@@else
  integrations: [sitemap()],
@@end
});
