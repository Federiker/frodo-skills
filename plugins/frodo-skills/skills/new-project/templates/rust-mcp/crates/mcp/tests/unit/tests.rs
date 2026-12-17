use rmcp::{
    RoleClient, ServiceExt,
    model::{CallToolRequestParams, CallToolResult},
    service::RunningService,
};

use crate::Server;

/// A client connected to a fresh server through an in-memory pipe, as a host would connect.
async fn connect() -> RunningService<RoleClient, ()> {
    let (server_io, client_io) = tokio::io::duplex(4096);
    tokio::spawn(async move { Server.serve(server_io).await.unwrap().waiting().await });
    ().serve(client_io).await.unwrap()
}

async fn greet(client: &RunningService<RoleClient, ()>, name: &str) -> CallToolResult {
    let arguments = serde_json::json!({ "name": name }).as_object().unwrap().clone();
    client
        .call_tool(CallToolRequestParams::new("greet").with_arguments(arguments))
        .await
        .unwrap()
}

fn text(result: &CallToolResult) -> &str {
    result.content[0].as_text().unwrap().text.as_str()
}

#[tokio::test]
async fn lists_the_tools() {
    let client = connect().await;
    let tools = client.list_all_tools().await.unwrap();
    assert_eq!(tools.iter().map(|tool| tool.name.as_ref()).collect::<Vec<_>>(), ["greet"]);
    client.cancel().await.unwrap();
}

#[tokio::test]
async fn greets_a_name() {
    let client = connect().await;
    let result = greet(&client, "  Ada ").await;
    assert_ne!(result.is_error, Some(true));
    assert_eq!(text(&result), "Hello, Ada!");
    client.cancel().await.unwrap();
}

#[tokio::test]
async fn reports_an_empty_name_as_a_failed_call() {
    let client = connect().await;
    let result = greet(&client, "   ").await;
    assert_eq!(result.is_error, Some(true));
    assert_eq!(text(&result), "a name is needed");
    client.cancel().await.unwrap();
}
