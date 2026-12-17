@@if postgres
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
@@end
@@if sqlite
import { migrate } from "drizzle-orm/libsql/migrator";
@@end
@@if postgres
import { beforeAll, describe, expect, it } from "vitest";
@@else
import { describe, expect, it } from "vitest";
@@end

@@if sqlite
import { connect, type Database, migrationsFolder } from "../../src/database";
@@end
@@if postgres
import { connect, type Database, migrationsFolder } from "../../src/database";
import * as schema from "../../src/schema";
@@end
import { addGreeting, listGreetings } from "../../src/greetings";

@@if sqlite
/** A fresh, migrated database in memory for each test. */
async function freshDatabase(): Promise<Database> {
  const db = connect(":memory:");
  await migrate(db, { migrationsFolder });
  return db;
}
@@end
@@if postgres
// Postgres in this process (PGlite), so tests need no server: migrated once, then copied for each test.
let migrated: PGlite;

beforeAll(async () => {
  migrated = new PGlite();
  await migrate(drizzle({ client: migrated, schema }), { migrationsFolder });
}, 60_000);

/** A fresh copy of the migrated database for each test. */
async function freshDatabase(): Promise<Database> {
  return drizzle({ client: (await migrated.clone()) as PGlite, schema });
}
@@end

@@if postgres
// Copying a PGlite database takes about a second, longer on a busy machine.
describe("greetings", { timeout: 20_000 }, () => {
@@else
describe("greetings", () => {
@@end
  it("stores greetings and lists them oldest first", async () => {
    const db = await freshDatabase();
    const ada = await addGreeting(db, "Ada");
    await addGreeting(db, "Grace");
    expect(ada).toMatchObject({ id: 1, name: "Ada" });
    expect((await listGreetings(db)).map(({ name }) => name)).toEqual(["Ada", "Grace"]);
  });

  it("lists nothing in a new database", async () => {
    expect(await listGreetings(await freshDatabase())).toEqual([]);
  });
@@if postgres

  it("connects lazily, so a pool can be made before the server is up", async () => {
    const db = connect("postgres://nobody@127.0.0.1:1/nothing");
    expect(db.$client).toBeDefined();
    await db.$client.end();
  });
@@end
});
