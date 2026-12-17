# %%scope%%/mcp

The MCP server, on the [MCP TypeScript SDK](https://ts.sdk.modelcontextprotocol.io/v2/)
(v2). `src/server.ts` registers the tools; `src/main.ts` serves them over
stdio, or with `--http` over Streamable HTTP on
`http://127.0.0.1:3001/mcp` (`MCP_PORT`). The tests connect a real MCP client
in memory and through the HTTP handler, with no server running.

- `mise run mcp` runs it over stdio (a host normally launches it instead).
- `mise run mcp:inspect` opens the MCP Inspector on it, to call the tools by
  hand.
- `.mcp.json` registers it with Claude Code in this repository.
