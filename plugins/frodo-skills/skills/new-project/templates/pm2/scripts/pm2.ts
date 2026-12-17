// Runs pm2 for this project (`bun scripts/pm2.ts <pm2 arguments>`, behind the root package.json's
// `dev:*` scripts). pm2 keeps one daemon per user, shared by every project, and the daemon keeps the
// folder it was started from as its working directory: started from here, it would stop this folder
// being deleted or moved (on Windows) for as long as it runs. So the daemon is started from the home
// folder first, and only then is the command run here.
import { spawnSync } from "node:child_process";
import { homedir } from "node:os";
import { join } from "node:path";

if (!Bun.which("pm2")) {
  console.error("pm2 is not installed: run `mise install`.");
  process.exit(1);
}
const windows = process.platform === "win32";

// `pm2 ping` starts the daemon when none is running. On Windows a new process inherits its parent's
// open handles, so a daemon started from here would keep this folder (and this command's output) open
// for as long as it runs: there, PowerShell's Start-Process starts it, which passes none on.
if (windows) {
  // It waits for `pm2 ping` alone: Start-Process -Wait would also wait for the daemon it starts.
  const start = [
    "$pm2 = (Get-Command pm2.cmd -ErrorAction Stop).Source",
    `$ping = Start-Process -FilePath $pm2 -ArgumentList ping -WorkingDirectory '${homedir()}' -WindowStyle Hidden -PassThru`,
    "$ping.WaitForExit()",
  ].join("; ");
  spawnSync("powershell", ["-NoProfile", "-NonInteractive", "-Command", start], { cwd: homedir(), stdio: "ignore" });
} else {
  spawnSync("pm2", ["ping"], { cwd: homedir(), stdio: "ignore" });
}

// mise installs pm2 as a .cmd script on Windows, which only a shell runs.
const result = spawnSync("pm2", process.argv.slice(2), {
  cwd: join(import.meta.dir, ".."),
  stdio: "inherit",
  shell: windows,
});
if (result.error) {
  console.error(result.error.message);
  process.exit(1);
}
process.exit(result.status ?? 1);
