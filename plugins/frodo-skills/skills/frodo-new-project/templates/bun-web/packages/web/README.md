# %%scope%%/web

The web interface: React on Vite. `mise run web:dev` serves it on
http://127.0.0.1:5173; `bun run --filter %%scope%%/web build` builds it into
`dist/`. Its tests run in happy-dom with Testing Library.
