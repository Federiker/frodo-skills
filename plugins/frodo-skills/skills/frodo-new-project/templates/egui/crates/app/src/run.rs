use std::{
    ffi::OsString,
    path::{Path, PathBuf},
    sync::{Arc, OnceLock},
};

use %%snake%%_instance::{Claim, Listening, claim, instance_name};

use crate::{
    app::App,
    diagnostics::{CrashLog, record_panics, surface_status_handler},
};

/// The window's and the app's name.
pub const TITLE: &str = "%%title%%";

/// The app's identifier: its settings live in `%APPDATA%\%%identifier%%\data`, its crash log in
/// `%LOCALAPPDATA%\%%identifier%%`.
pub const APP_ID: &str = "%%identifier%%";

/// The app's version, as the crash log names it.
pub const VERSION: &str = env!("CARGO_PKG_VERSION");

/// The window's icon (assets/icon.png, written from assets/icon.svg by `mise run icons`).
const ICON: &[u8] = include_bytes!("../assets/icon.png");

/// The window: no system title bar (the app draws its own; on Windows 11 it keeps its shadow and round corners),
/// its size and place kept between runs, files dropped on it accepted; the frames it cannot show written in the crash
/// log, when there is one.
#[must_use]
pub fn native_options(log: Option<&CrashLog>) -> eframe::NativeOptions {
    let mut viewport = egui::ViewportBuilder::default()
        .with_title(TITLE)
        .with_app_id(APP_ID)
        .with_inner_size([1120.0, 760.0])
        .with_min_inner_size([640.0, 440.0])
        .with_decorations(false)
        .with_drag_and_drop(true);
    if let Ok(icon) = eframe::icon_data::from_png_bytes(ICON) {
        viewport = viewport.with_icon(Arc::new(icon));
    }
    let mut options = eframe::NativeOptions { viewport, persist_window: true, centered: true, ..Default::default() };
    if let Some(log) = log {
        options.wgpu_options.on_surface_status = surface_status_handler(log.clone());
    }
    options
}

/// The file named on the command line, if any: the first argument after the program's own name (an empty one names
/// nothing). Explorer gives a double-clicked file's path in quotes (`"%1"`), which reads as one argument, spaces and
/// all.
#[must_use]
pub fn file_from_arguments(arguments: impl IntoIterator<Item = OsString>) -> Option<PathBuf> {
    arguments.into_iter().nth(1).filter(|argument| !argument.is_empty()).map(PathBuf::from)
}

/// The app's own local folder, for what stays on this computer (the crash log): `%LOCALAPPDATA%\%%identifier%%` on
/// Windows, the XDG data folder elsewhere; the system's settings read through `variable` (the tests give their own).
///
/// # Errors
///
/// When none of `LOCALAPPDATA`, `XDG_DATA_HOME` or `HOME` is set.
pub fn local_data_folder(variable: impl Fn(&str) -> Option<OsString>) -> Result<PathBuf, String> {
    let set = |name: &str| variable(name).filter(|value| !value.is_empty()).map(PathBuf::from);
    let base = set("LOCALAPPDATA")
        .or_else(|| set("XDG_DATA_HOME"))
        .or_else(|| set("HOME").map(|home| home.join(".local").join("share")))
        .ok_or_else(|| "the local data folder is not known: LOCALAPPDATA is not set".to_owned())?;
    Ok(base.join(APP_ID))
}

/// What this start of the app is.
#[derive(Debug)]
pub enum Start {
    /// Another %%title%% is running and was handed the file: this start ends.
    Handed,
    /// This is the %%title%% that runs, listening for the starts that follow; with none when it could not tell
    /// whether it is alone (it then runs all the same, and says why on the standard error).
    Alone(Option<Listening>),
}

/// Becomes the one %%title%% for this user, or hands `file` to the one running ([`claim`]); `wake` is called as a
/// second start is heard. A user the system cannot name, or a socket that cannot be made, leaves the app running as
/// it is.
pub fn start(
    user: Result<String, impl std::error::Error>,
    file: Option<&Path>,
    wake: impl Fn() + Send + Sync + 'static,
) -> Start {
    let claimed = user
        .map_err(|error| error.to_string())
        .and_then(|user| claim(&instance_name(APP_ID, &user), file, wake).map_err(|error| error.to_string()));
    match claimed {
        Ok(Claim::Handed) => Start::Handed,
        Ok(Claim::First(listening)) => Start::Alone(Some(listening)),
        Err(error) => {
            eprintln!("{TITLE}: cannot tell whether another window is open, so this one opens: {error}");
            Start::Alone(None)
        }
    }
}

/// Opens the window and runs the app until it closes. One %%title%% at a time: when another is running, the file this
/// start was given (if any) is handed to it, its window comes to the front, and this start ends without a window. The
/// crash log, in the local folder, records when the app starts and closes, each panic, and the frames the window cannot
/// show.
///
/// # Errors
///
/// When the window or its graphics cannot be made.
pub fn run() -> eframe::Result {
    let file = file_from_arguments(std::env::args_os());
    let window = Arc::new(OnceLock::<egui::Context>::new());
    let woken = Arc::clone(&window);
    let listening = match start(whoami::username(), file.as_deref(), move || {
        if let Some(ctx) = woken.get() {
            ctx.request_repaint();
        }
    }) {
        Start::Handed => return Ok(()),
        Start::Alone(listening) => listening,
    };
    let log = match local_data_folder(|name| std::env::var_os(name)) {
        Ok(folder) => Some(CrashLog::in_folder(&folder)),
        Err(error) => {
            eprintln!("{TITLE}: no crash log is kept: {error}");
            None
        }
    };
    if let Some(log) = &log {
        record_panics(log.clone());
        log.note(&format!("{TITLE} {VERSION} started."));
    }
    let ran = eframe::run_native(
        APP_ID,
        native_options(log.as_ref()),
        Box::new(|cc| {
            window.set(cc.egui_ctx.clone()).ok();
            let mut app = App::new(&cc.egui_ctx, cc.storage);
            app.hear_second_starts(listening);
            if let Some(file) = file {
                app.open(file);
            }
            Ok(Box::new(app))
        }),
    );
    if let Some(log) = &log {
        match &ran {
            Ok(()) => log.note(&format!("{TITLE} closed.")),
            Err(error) => log.note(&format!("{TITLE} stopped: {error}")),
        }
    }
    ran
}
