@@if sqlite
import { type LibSQLDatabase, drizzle } from "drizzle-orm/libsql";
@@end
@@if postgres
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/postgres-js";
@@end
import { fileURLToPath } from "node:url";

import * as schema from "./schema";

@@if sqlite
/** A database with this project's schema: a file (`file:data/…`) or, in tests, `:memory:`. */
export type Database = LibSQLDatabase<typeof schema>;

/** Opens the database at a libSQL URL (DATABASE_URL); the file is created when missing. */
export function connect(url: string): Database {
  return drizzle({ connection: { url }, schema });
}
@@end
@@if postgres
/** A database with this project's schema, on any Postgres driver: postgres.js, or PGlite in tests. */
export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;

/** A connection pool to a Postgres URL (DATABASE_URL); it connects on the first query. */
export function connect(url: string) {
  return drizzle(url, { schema });
}
@@end

/** The migrations folder, which drizzle-kit writes and the migrators read. */
export const migrationsFolder = fileURLToPath(new URL("../migrations", import.meta.url));
