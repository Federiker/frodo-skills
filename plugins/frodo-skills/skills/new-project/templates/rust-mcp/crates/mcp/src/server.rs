use rmcp::{ServerHandler, handler::server::wrapper::Parameters, tool, tool_handler, tool_router};
use schemars::JsonSchema;
use serde::Deserialize;

/// The `greet` tool's input.
#[derive(Debug, Deserialize, JsonSchema)]
pub struct GreetParams {
    /// Who to greet.
    pub name: String,
}

/// The MCP server: its tools are the methods below; a tool's error is shown to the model as a
/// failed call (`isError`), not as a protocol error.
#[derive(Debug, Clone, Copy, Default)]
pub struct Server;

#[tool_router]
impl Server {
    /// Greets someone: the scaffold's sample, to be replaced by the project's first real tool.
    #[tool(description = "Greets someone by name.")]
@@if otel
    #[tracing::instrument(skip(self))]
@@end
    async fn greet(&self, Parameters(params): Parameters<GreetParams>) -> Result<String, String> {
        %%snake%%_core::greeting(&params.name).map_err(|error| error.to_string())
    }
}

#[tool_handler(name = "%%name%%")]
#[expect(
    clippy::unused_async_trait_impl,
    reason = "rmcp's #[tool_handler] writes the handlers as async functions that may not await"
)]
impl ServerHandler for Server {}
