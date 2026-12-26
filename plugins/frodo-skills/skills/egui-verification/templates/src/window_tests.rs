// The window tests' build (feature `window-tests`): the app as it always opens, but with everything it keeps in the
// folder the tests name, never the system's app data. It writes its window's handle there (`window-<process id>`), so
// the tests find the window without looking at any other.
use std::{
    env, fs,
    path::{Path, PathBuf},
    process,
};

use eframe::egui_wgpu::wgpu::rwh::{HasWindowHandle, RawWindowHandle};

// This build never goes out: a release build with it does not compile.
#[cfg(not(debug_assertions))]
compile_error!("The feature window-tests is for the window tests' debug build, never a release.");

/// The variable naming the folder (one that exists) the window tests give the app.
const DATA: &str = "WINDOW_TESTS_DATA";

/// The folder the tests gave: the app refuses to start without one, so it can never touch the user's own data.
///
/// # Errors
///
/// When the variable is not set, or names no folder.
pub fn folder() -> Result<PathBuf, eframe::Error> {
    env::var_os(DATA)
        .map(PathBuf::from)
        .filter(|folder| folder.is_dir())
        .ok_or_else(|| {
            let words = format!("This is the window tests' build: it opens only with {DATA} naming a folder.");
            eframe::Error::AppCreation(words.into())
        })
}

/// Writes the window's handle in `folder`; called as eframe makes the app.
///
/// # Errors
///
/// When the window has no handle of Windows', or the file cannot be written.
pub fn tell_window(cc: &eframe::CreationContext<'_>, folder: &Path) -> Result<(), String> {
    let handle = cc.window_handle().map_err(|error| error.to_string())?;
    let RawWindowHandle::Win32(window) = handle.as_raw() else {
        return Err("the window tests need a Windows window".to_owned());
    };
    let path = folder.join(format!("window-{}", process::id()));
    fs::write(path, window.hwnd.get().to_string()).map_err(|error| error.to_string())
}
