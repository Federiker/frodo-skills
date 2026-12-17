//! The MCP server over stdio (what Claude Code, Claude Desktop and the MCP Inspector launch):
//! only wiring, so the behaviour lives (and is tested) in server.rs. Logs go to stderr; stdout
//! carries the protocol.
use rmcp::{ServiceExt, transport::stdio};

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
@@if otel
    let _telemetry = %%snake%%_telemetry::init(&%%snake%%_telemetry::Config::from_env("%%name%%-mcp"))?;
@@end
    let service = %%snake%%_mcp::Server.serve(stdio()).await?;
    service.waiting().await?;
    Ok(())
}
