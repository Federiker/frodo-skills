// drizzle-kit: `mise run db:generate` writes a migration in migrations/ from the changes to
// src/schema.ts (review it, and commit it with the schema); `bun run --filter %%scope%%/db db:studio`
// browses DATABASE_URL.
import { defineConfig } from "drizzle-kit";

export default defineConfig({
@@if sqlite
  dialect: "turso",
@@end
@@if postgres
  dialect: "postgresql",
@@end
  schema: "./src/schema.ts",
  out: "./migrations",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
