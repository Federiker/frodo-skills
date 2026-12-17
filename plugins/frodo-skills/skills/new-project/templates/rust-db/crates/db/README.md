# %%snake%%_db

The database, with [sqlx](https://docs.rs/sqlx): `open` connects and applies
the migrations in `migrations/` (compiled in), and the queries sit beside it
(`src/greetings.rs`, the scaffold's sample). Queries are checked at run time,
by the tests, so building needs no database.

@@if sqlite
SQLite (bundled, no system library). The tests use a fresh database in memory
each.
@@end
@@if postgres
Postgres: `DATABASE_URL` is the embedded Postgres that `bun run dev:start`
runs. Each test gets a fresh database on it (`#[sqlx::test]`), so
`mise run rust:test` and `rust:coverage` start that Postgres first when it is
not running (`mise run db:up`).
@@end

- A schema change is a new migration, `migrations/NNNN_what.sql` with the next
  number; a committed migration is never edited.
