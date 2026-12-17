/**
 * The dev server, run by pm2 (https://pm2.keymetrics.io/docs/usage/application-declaration/) through the
 * package.json scripts: `bun run dev:start`, `dev:stop`, `dev:restart`, `dev:status` and `dev:logs`. No Docker.
 */
module.exports = {
  apps: [
    {
      // Astro's dev server on 127.0.0.1:4321 (it reloads by itself).
      name: "%%name%%",
      script: "bun",
      args: "run dev",
      interpreter: "none",
      cwd: __dirname,
      namespace: "%%name%%",
    },
  ],
};
