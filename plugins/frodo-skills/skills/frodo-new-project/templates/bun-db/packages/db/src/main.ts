// `mise run db:migrate`: applies the migrations in migrations/ to DATABASE_URL (.env.example) that it
// has not applied yet. Only wiring; the schema and queries are tested in tests/unit.
@@if sqlite
import { migrate } from "drizzle-orm/libsql/migrator";
@@end
@@if postgres
import { migrate } from "drizzle-orm/postgres-js/migrator";
@@end

import { connect, migrationsFolder } from "./database";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set (copy .env.example to .env).");
  process.exit(1);
}
const db = connect(url);
await migrate(db, { migrationsFolder });
@@if postgres
await db.$client.end();
@@end
console.log("The database is up to date.");
