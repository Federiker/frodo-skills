# %%scope%%/db

The database, with [Drizzle](https://orm.drizzle.team): the tables in
`src/schema.ts`, the queries beside them (`src/greetings.ts`, the scaffold's
sample), and the migrations in `migrations/`, written by drizzle-kit and
committed.

@@if sqlite
SQLite through libSQL: `DATABASE_URL` is a file (`file:data/%%snake%%.db`, not
in Git). The tests use a fresh database in memory each.
@@end
@@if postgres
Postgres through postgres.js: `DATABASE_URL` is the embedded Postgres that
`bun run dev:start` runs. The tests use [PGlite](https://pglite.dev), a real
Postgres in the test process, fresh for each test, so they need no server.
@@end

- After changing the schema: `mise run db:generate`, then review the new
  migration and commit it with the schema.
- `mise run db:migrate` applies the pending migrations to `DATABASE_URL`.
- `bun run --filter %%scope%%/db db:studio` browses the data.
