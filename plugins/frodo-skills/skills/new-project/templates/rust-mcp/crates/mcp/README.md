# %%snake%%_mcp

The MCP server, on [rmcp](https://docs.rs/rmcp), over stdio: the `%%name%%-mcp`
binary. Its tools are the `#[tool]` methods in `src/server.rs`; the tests
connect a real MCP client through an in-memory pipe.

- `mise run mcp` runs it (a host normally launches it instead).
- `mise run mcp:inspect` opens the MCP Inspector on it, to call the tools by
  hand.
- `.mcp.json` registers it with Claude Code in this repository.
