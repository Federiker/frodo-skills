import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { describe, expect, it } from "vitest";

import { handleHttp } from "../../src/http";

const base = "http://127.0.0.1:3001";

/** Sends a request as the server receives it: with the Host header every real request carries. */
function send(input: string | URL | Request, init?: RequestInit): Promise<Response> {
  const request = new Request(input, init);
  if (!request.headers.has("host")) request.headers.set("host", new URL(request.url).host);
  return handleHttp(request);
}

describe("handleHttp", () => {
  it("serves MCP on /mcp", async () => {
    // The client's requests go straight to the handler: no server is listening.
    const transport = new StreamableHTTPClientTransport(new URL(`${base}/mcp`), { fetch: send });
    const client = new Client({ name: "tests", version: "0.0.0" });
    await client.connect(transport);
    const result = await client.callTool({ name: "greet", arguments: { name: "Ada" } });
    expect(result.content).toEqual([{ type: "text", text: "Hello, Ada!" }]);
    await client.close();
  });

  it("answers the health check", async () => {
    const response = await send(`${base}/health`);
    expect(await response.json()).toEqual({ ok: true });
  });

  it("answers anything else with 404", async () => {
    expect((await send(`${base}/elsewhere`)).status).toBe(404);
  });

  it("refuses a host other than localhost", async () => {
    expect((await send("http://attacker.example/mcp", { method: "POST" })).status).toBe(403);
  });

  it("refuses a page from another origin", async () => {
    const response = await send(`${base}/mcp`, { method: "POST", headers: { origin: "https://attacker.example" } });
    expect(response.status).toBe(403);
  });
});
