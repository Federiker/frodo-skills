# %%scope%%/site

The website: a fully static [Astro](https://astro.build/) site with React
components. `astro build` writes plain files to `dist/` that any static host
can serve.

- Pages are `.astro` files in `src/pages/` (one per address), sharing
  `src/layouts/Layout.astro`.
- Components are React (`src/components/`), rendered at build time; one marked
  `client:load` (or another `client:` directive) also runs in the browser, as
  the sample `Greeter` does.
- The components have Vitest tests (`tests/unit/`); `astro check` type-checks
  the pages and the TypeScript together.

```sh
mise run site:dev      # http://127.0.0.1:4321
mise run site:build    # type-check, then build to packages/site/dist
bun run --filter %%scope%%/site preview   # serve the built site
```
