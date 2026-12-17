# %%scope%%/server

The HTTP server, on `Bun.serve`. `src/main.ts` only starts it; `src/app.ts`
answers the requests with standard `Request` and `Response`, so its tests need
no running server.

- `mise run server:dev` runs it, restarted when its sources change (port from
  `PORT`, 3000 by default).
- `bun run --filter %%scope%%/server build` bundles it into `dist/`.
