//! The native commands the interface calls through `%%scope%%/client`. Arguments arrive in
//! camelCase over IPC; errors go back as their message, which the client rejects with.

/// The greeting for a name, from the core library.
///
/// # Errors
///
/// The core's message when the name is empty.
#[tauri::command]
pub fn greet(name: &str) -> Result<String, String> {
    %%snake%%_core::greeting(name).map_err(|error| error.to_string())
}
