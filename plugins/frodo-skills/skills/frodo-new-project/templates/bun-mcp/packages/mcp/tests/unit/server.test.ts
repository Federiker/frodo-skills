import { Client, InMemoryTransport } from "@modelcontextprotocol/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createServer } from "../../src/server";

// A real MCP client connected to the server in memory, as a host would connect over stdio.
let client: Client;

beforeEach(async () => {
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await createServer().connect(serverTransport);
  client = new Client({ name: "tests", version: "0.0.0" });
  await client.connect(clientTransport);
});

afterEach(async () => {
  await client.close();
});

describe("the MCP server", () => {
  it("lists its tools", async () => {
    const { tools } = await client.listTools();
    expect(tools.map((tool) => tool.name)).toEqual(["greet"]);
  });

  it("greets a name", async () => {
    const result = await client.callTool({ name: "greet", arguments: { name: "  Ada " } });
    expect(result.content).toEqual([{ type: "text", text: "Hello, Ada!" }]);
    expect(result.isError).toBeFalsy();
  });

  it("reports an empty name as a failed call", async () => {
    const result = await client.callTool({ name: "greet", arguments: { name: "   " } });
    expect(result.content).toEqual([{ type: "text", text: "A name is needed." }]);
    expect(result.isError).toBe(true);
  });
});
