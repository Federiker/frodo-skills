// Makes sure the embedded Postgres is running for the Rust database tests (`mise run rust:test` and
// `rust:coverage` depend on it): when nothing answers on 127.0.0.1:5432, it starts the postgres
// service under pm2 and waits for it. `bun run dev:stop` stops it again.
import { closeSync, openSync } from "node:fs";
import { connect } from "node:net";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const port = 5432;

if (!(await listening())) {
  console.log("Starting the embedded Postgres under pm2 (log in tmp/db-up.log)...");
  const log = openSync(join(root, "tmp", "db-up.log"), "a");
  // Through scripts/pm2.ts, which starts pm2's daemon outside this folder.
  const command = [process.execPath, join(root, "scripts", "pm2.ts"), "start", "ecosystem.config.cjs", "--only", "postgres"];
  const started = Bun.spawnSync(command, {
    cwd: root,
    stdio: ["ignore", log, log],
  });
  closeSync(log);
  if (started.exitCode !== 0) fail("pm2 could not start postgres; see tmp/db-up.log.");
  const deadline = Date.now() + 90_000;
  while (!(await listening())) {
    if (Date.now() > deadline) fail("Postgres did not answer within 90 seconds; see `bun run dev:logs`.");
    await Bun.sleep(500);
  }
  console.log("Postgres is up on 127.0.0.1:5432.");
}

function listening(): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = connect(port, "127.0.0.1");
    socket.once("connect", () => {
      socket.end();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
  });
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}
