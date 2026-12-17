import { greeting } from "%%scope%%/core";
@@if otel
import { withSpan } from "%%scope%%/telemetry";
@@end
import { type CallToolResult, McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";

/**
 * A fresh MCP server with every tool registered. Each connection (stdio) or request (HTTP) gets its
 * own instance, so a server holds no state between them; shared state lives in the packages it uses.
 * A tool's failure is returned with `isError`, so the model sees it, rather than thrown.
 */
export function createServer(): McpServer {
  const server = new McpServer({ name: "%%name%%", version: "0.1.0" });

  // The scaffold's sample, to be replaced by the project's first real tool.
  server.registerTool(
    "greet",
    {
      description: "Greets someone by name.",
      inputSchema: z.object({ name: z.string().describe("Who to greet.") }),
    },
@@if otel
    async ({ name }) => withSpan("tool greet", async () => toolResult(() => greeting(name))),
@@else
    async ({ name }) => toolResult(() => greeting(name)),
@@end
  );

  return server;
}

/** A tool's text answer, or its error as a failed call. */
function toolResult(answer: () => string): CallToolResult {
  try {
    return { content: [{ type: "text", text: answer() }] };
  } catch (error) {
    return { content: [{ type: "text", text: error instanceof Error ? error.message : String(error) }], isError: true };
  }
}
