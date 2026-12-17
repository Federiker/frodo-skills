use std::{
    fs::{self, OpenOptions},
    io::{self, Write},
    path::{Path, PathBuf},
};

use jiff::Timestamp;

/// The log's name, in the app's local folder.
pub const LOG_NAME: &str = "%%name%%.log";

/// The log before it was started again, beside it.
pub const OLD_LOG_NAME: &str = "%%name%%.old.log";

/// How large the log grows before it is started again (the one before kept as [`OLD_LOG_NAME`]).
pub const LOG_LIMIT: u64 = 256 * 1024;

/// What went wrong in the app, kept on this computer to be sent along with a report (it has no console to tell):
/// `%%name%%.log` in the app's local folder, an entry a line (a panic's backtrace on the lines after), each starting
/// with its time in UTC. When the program starts and closes, a panic, and the frames the window could not show.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CrashLog {
    path: PathBuf,
}

impl CrashLog {
    /// The log in a folder (the app's local folder; a temporary one in the tests).
    #[must_use]
    pub fn in_folder(folder: &Path) -> Self {
        Self {
            path: folder.join(LOG_NAME),
        }
    }

    #[must_use]
    pub fn path(&self) -> &Path {
        &self.path
    }

    /// Adds an entry at its end (the folder made when it is not there yet); a log grown past [`LOG_LIMIT`] is started
    /// again first, the one before kept beside it in place of any older.
    ///
    /// # Errors
    ///
    /// When the folder or the log cannot be made or written.
    pub fn write(&self, at: Timestamp, entry: &str) -> io::Result<()> {
        if let Some(folder) = self.path.parent() {
            fs::create_dir_all(folder)?;
        }
        if fs::metadata(&self.path).is_ok_and(|metadata| metadata.len() >= LOG_LIMIT) {
            fs::rename(&self.path, self.path.with_file_name(OLD_LOG_NAME))?;
        }
        let mut file = OpenOptions::new().create(true).append(true).open(&self.path)?;
        writeln!(file, "{at:.0} {entry}")
    }

    /// Adds an entry now; one that cannot be written is told on the standard error, the only place left.
    pub fn note(&self, entry: &str) {
        if let Err(error) = self.write(Timestamp::now(), entry) {
            eprintln!(
                "%%title%%: “{entry}” could not be written to {}: {error}",
                self.path.display()
            );
        }
    }
}
