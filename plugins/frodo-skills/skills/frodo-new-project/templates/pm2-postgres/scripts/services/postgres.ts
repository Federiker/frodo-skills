// An embedded Postgres for local development, run by pm2 (ecosystem.config.cjs): port 5432, its
// data in data/pgdata (not in Git), the `%%snake%%` database created on the first start. The
// connection is DATABASE_URL in .env.example. Development only: the password is not a secret.
// pm2 loads this file with require(), so it has no top-level await.
import { existsSync } from "node:fs";
import { join } from "node:path";

import EmbeddedPostgres from "embedded-postgres";

const databaseDir = join(import.meta.dir, "..", "..", "data", "pgdata");
const database = "%%snake%%";

async function main() {
  const pg = new EmbeddedPostgres({
    databaseDir,
    user: "postgres",
    password: "postgres",
    port: 5432,
    persistent: true,
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
  });

  if (!existsSync(join(databaseDir, "PG_VERSION"))) {
    console.log("No database folder yet: creating it.");
    await pg.initialise();
  }
  await pg.start();
  try {
    await pg.createDatabase(database);
    console.log(`Created the ${database} database.`);
  } catch {
    // It already exists.
  }
  console.log(`Postgres running on 127.0.0.1:5432 (database ${database}).`);

  const shutdown = async () => {
    await pg.stop();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
  // pm2 asks with a message instead (shutdown_with_message): Windows has no signals to send.
  process.on("message", (message) => {
    if (message === "shutdown") void shutdown();
  });
}

main().catch((error: unknown) => {
  console.error("Postgres failed to start:", error);
  process.exit(1);
});
