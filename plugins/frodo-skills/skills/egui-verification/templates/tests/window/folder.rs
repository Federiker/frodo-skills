// A test's own folder: the app's data and the files it works on, gone when the test ends.
use std::{
    fs,
    path::{Path, PathBuf},
};

use tempfile::TempDir;

use crate::{app::App, outcome::Outcome};

/// The folder, deleted with everything in it when dropped: keep it until the app has ended.
pub struct Folder {
    folder: TempDir,
}

impl Folder {
    /// A new, empty folder in the system's temporary folder, with room for the app's data.
    pub fn new() -> Outcome<Self> {
        let folder = tempfile::Builder::new().prefix("window-tests-").tempdir()?;
        fs::create_dir(folder.path().join("app-data"))?;
        Ok(Self { folder })
    }

    /// The app's data: its settings, its logs, eframe's window place.
    pub fn app_data(&self) -> PathBuf {
        self.folder.path().join("app-data")
    }

    /// A path in the folder, for a file to open or to be made.
    pub fn path(&self, name: &str) -> PathBuf {
        self.folder.path().join(name)
    }

    /// Launches the app and finds its window.
    pub fn launch(&self) -> Outcome<App> {
        App::launch(&self.app_data(), &self.path("errors.txt"), None)
    }

    /// Launches the app on `file`, as Windows does when the file is opened with it.
    pub fn launch_on(&self, file: &Path) -> Outcome<App> {
        App::launch(&self.app_data(), &self.path("errors.txt"), Some(file))
    }
}
