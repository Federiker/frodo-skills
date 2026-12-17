#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
//! The app's entry point: only wiring (the commands live, and are tested, in `commands.rs`).

use tauri::{Manager, WebviewWindow};

mod commands;

#[cfg(test)]
#[path = "../tests/unit/commands.rs"]
mod commands_tests;

#[expect(clippy::expect_used, reason = "the app cannot run if Tauri does not start")]
fn main() {
    tauri::Builder::default()
        // One app at a time: a second launch brings the open window forward and quits. The plugin must be the
        // first registered.
        .plugin(tauri_plugin_single_instance::init(|app, _arguments, _folder| {
            if let Some(window) = app.get_webview_window("main") {
                bring_forward(&window);
            }
        }))
        .invoke_handler(tauri::generate_handler![commands::greet])
        .run(tauri::generate_context!())
        .expect("error while running the app");
}

/// Each step is a request to the system, which may decline it; the window is there whatever it does.
fn bring_forward(window: &WebviewWindow) {
    let _ = window.unminimize();
    let _ = window.show();
    let _ = window.set_focus();
}
