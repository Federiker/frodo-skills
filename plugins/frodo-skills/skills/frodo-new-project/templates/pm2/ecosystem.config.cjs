/**
 * The local services, run by pm2 (https://pm2.keymetrics.io/docs/usage/application-declaration/)
 * through the root package.json's scripts: `bun run dev:start`, `dev:stop`, `dev:restart`,
 * `dev:status` and `dev:logs`. Each service is a Bun script, a package or a program from mise.toml;
 * no Docker.
 */
@@if web|site
const { join } = require("node:path");
@@end

module.exports = {
  apps: [
@@if postgres
    {
      name: "postgres",
      script: "./scripts/services/postgres.ts",
      interpreter: "bun",
      cwd: __dirname,
      namespace: "%%name%%",
      // Stopped with a message, so it shuts down cleanly (pm2 cannot signal a process on Windows).
      shutdown_with_message: true,
      kill_timeout: 15000,
    },
@@end
@@if maildev
    {
      name: "maildev",
      script: "./scripts/services/maildev.ts",
      interpreter: "bun",
      cwd: __dirname,
      namespace: "%%name%%",
      // Stopped with a message, so it shuts down cleanly (pm2 cannot signal a process on Windows).
      shutdown_with_message: true,
      kill_timeout: 15000,
    },
@@end
@@if fakecloud
    {
      // fakecloud, the local AWS (https://fakecloud.dev): every service on 127.0.0.1:4566
      // (AWS_ENDPOINT_URL in .env.example). Its state persists in data/fakecloud, except on Windows,
      // where persistence fails (fakecloud 0.51) and the state lasts until it stops. Lambda, ECS,
      // RDS, ElastiCache and EC2 need a container engine, so here they serve metadata only.
      name: "fakecloud",
      script: "fakecloud",
      args:
        process.platform === "win32"
          ? ["--addr", "127.0.0.1:4566"]
          : ["--addr", "127.0.0.1:4566", "--storage-mode", "persistent", "--data-path", "data/fakecloud"],
      interpreter: "none",
      cwd: __dirname,
      namespace: "%%name%%",
    },
@@end
@@if oauth
    {
      name: "oauth",
      script: "./scripts/services/oauth.ts",
      interpreter: "bun",
      cwd: __dirname,
      namespace: "%%name%%",
      // Stopped with a message, so it shuts down cleanly (pm2 cannot signal a process on Windows).
      shutdown_with_message: true,
      kill_timeout: 15000,
    },
@@end
@@if mockoon
    {
      // The fake third-party API on 127.0.0.1:3100, from mocks/api.json (edit it with Mockoon's
      // desktop app, or by hand); restarted when the file changes.
      name: "mock-api",
      script: "bun",
      args: "run mock:api",
      interpreter: "none",
      cwd: __dirname,
      namespace: "%%name%%",
      watch: ["mocks/api.json"],
    },
@@end
@@if dodo
    {
      // The fake Dodo Payments API on 127.0.0.1:3200, from mocks/dodo-payments.json (Mockoon, like
      // mock-api); restarted when the file changes.
      name: "dodo-payments",
      script: "bun",
      args: "run mock:dodo",
      interpreter: "none",
      cwd: __dirname,
      namespace: "%%name%%",
      watch: ["mocks/dodo-payments.json"],
    },
@@end
@@if fakellm
    {
      // The fake model API on 127.0.0.1:4010 (packages/fake-llm), restarted when its script changes.
      name: "fake-llm",
      script: "./packages/fake-llm/src/main.ts",
      interpreter: "bun",
      cwd: __dirname,
      namespace: "%%name%%",
      watch: ["mocks/llm.json", "packages/fake-llm/src"],
    },
@@end
@@if otel
    {
      // Jaeger: traces sent over OTLP (4317 gRPC, 4318 HTTP) and its interface on
      // http://127.0.0.1:16686, in memory until it stops.
      name: "jaeger",
      script: "jaeger",
      interpreter: "none",
      cwd: __dirname,
      namespace: "%%name%%",
    },
@@end
@@if bun server
    {
      // Restarted by pm2 when its sources (or the core's) change.
      name: "server",
      script: "./packages/server/src/main.ts",
      interpreter: "bun",
      cwd: __dirname,
      namespace: "%%name%%",
      watch: ["packages/server/src", "packages/core/src"],
      env: { PORT: "3000" },
    },
@@end
@@if bun mcp
    {
      // The MCP server over Streamable HTTP on http://127.0.0.1:3001/mcp, restarted when its sources
      // (or the core's) change. Hosts that launch it over stdio (.mcp.json) need none of this.
      name: "mcp",
      script: "./packages/mcp/src/main.ts",
      args: "--http",
      interpreter: "bun",
      cwd: __dirname,
      namespace: "%%name%%",
      watch: ["packages/mcp/src", "packages/core/src"],
      env: { MCP_PORT: "3001" },
    },
@@end
@@if site
    {
      // The website's Astro dev server on 127.0.0.1:4321 (it reloads by itself).
      name: "site",
      script: "bun",
      args: "run dev",
      interpreter: "none",
      cwd: join(__dirname, "packages", "site"),
      namespace: "%%name%%",
    },
@@end
@@if bun web
    {
      // The web package's own `dev` script (Vite on 127.0.0.1:5173).
      name: "web",
      script: "bun",
      args: "run dev",
      interpreter: "none",
      cwd: join(__dirname, "packages", "web"),
      namespace: "%%name%%",
    },
@@end
  ],
};
