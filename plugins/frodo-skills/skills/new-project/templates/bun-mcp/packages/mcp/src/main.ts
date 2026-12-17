// The MCP server's entry point: only wiring, so the behaviour lives (and is tested) in server.ts and
// http.ts. Over stdio by default (what Claude Code, Claude Desktop and the MCP Inspector launch); with
// `--http`, Streamable HTTP on http://127.0.0.1:<MCP_PORT>/mcp. Logs go to stderr: stdout carries the
// protocol.
@@if otel
import { startTelemetry } from "%%scope%%/telemetry";
@@end
import { serveStdio } from "@modelcontextprotocol/server/stdio";

import { handleHttp } from "./http";
import { createServer } from "./server";

@@if otel
startTelemetry("%%name%%-mcp");
@@end
if (process.argv.includes("--http")) {
  const port = Number(process.env.MCP_PORT) || 3001;
  const server = Bun.serve({ port, hostname: "127.0.0.1", fetch: handleHttp });
  console.error(`MCP over HTTP on ${server.url}mcp`);
} else {
  serveStdio(() => createServer());
}
