// Builds, checks and uploads the site to Cloudflare Pages (`mise run deploy`; `--dry-run` uploads nothing).
// Wrangler is not a dependency: it is fetched when run, at the version below, since it brings Cloudflare's
// local runtime (about 120 MB). Its usage reports are turned off. Create the Pages project once, in
// Cloudflare's dashboard (Workers & Pages › Create › Pages › Upload assets), with `main` as its production
// branch, and give it the site's domain.
import { spawnSync } from "node:child_process";
import { join } from "node:path";

const WRANGLER = "wrangler@%%v.wrangler%%";
const PROJECT = "%%cloudflareProject%%";

const root = join(import.meta.dir, "..");
const dryRun = process.argv.includes("--dry-run");

const missing = ["CLOUDFLARE_API_TOKEN", "CLOUDFLARE_ACCOUNT_ID"].filter((name) => !process.env[name]);
if (missing.length > 0 && !dryRun) {
  console.error(`Set ${missing.join(" and ")} in .env first (see .env.example). Nothing was deployed.`);
  process.exit(1);
}

run("mise", ["run", "build"]);
run("mise", ["run", "site:check"]);

const upload = ["x", WRANGLER, "pages", "deploy", "dist", "--project-name", PROJECT, "--branch", "main"];
if (dryRun) {
  console.log(`Dry run: bun ${upload.join(" ")}`);
} else {
  run("bun", upload);
}

function run(command: string, args: string[]) {
  const result = spawnSync(command, args, {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, WRANGLER_SEND_METRICS: "false" },
  });
  if (result.error) console.error(result.error.message);
  if (result.status !== 0) {
    console.error(`"${command} ${args.join(" ")}" failed. Nothing more was done.`);
    process.exit(1);
  }
}
