import {
  createMcpHandler,
  hostHeaderValidationResponse,
  localhostAllowedHostnames,
  localhostAllowedOrigins,
  originValidationResponse,
} from "@modelcontextprotocol/server";

import { createServer } from "./server";

const mcp = createMcpHandler(() => createServer());

/**
 * The Streamable HTTP endpoint, on standard Request and Response so tests need no running server:
 * MCP on `/mcp`, a health check on `/health`. Only localhost hosts and origins are accepted, which
 * guards the local server against DNS rebinding; a deployed server would add authorization here.
 */
export async function handleHttp(request: Request): Promise<Response> {
  const rejected =
    hostHeaderValidationResponse(request, localhostAllowedHostnames()) ??
    originValidationResponse(request, localhostAllowedOrigins());
  if (rejected) return rejected;

  const { pathname } = new URL(request.url);
  if (pathname === "/mcp") return mcp.fetch(request);
  if (request.method === "GET" && pathname === "/health") return Response.json({ ok: true });
  return Response.json({ error: "Not found." }, { status: 404 });
}
