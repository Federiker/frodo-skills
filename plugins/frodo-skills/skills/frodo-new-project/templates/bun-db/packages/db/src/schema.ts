// The tables, with Drizzle. A change here needs a migration: `mise run db:generate`.
@@if sqlite
import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** The scaffold's sample table, to be replaced by the project's own. */
export const greetings = sqliteTable("greetings", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  createdAt: text("created_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});
@@end
@@if postgres
import { integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

/** The scaffold's sample table, to be replaced by the project's own. */
export const greetings = pgTable("greetings", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
@@end
