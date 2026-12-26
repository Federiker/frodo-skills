// The app process a test launched: the only one it acts on, killed when the test ends, however it ends.
use std::{
    fs::{self, File},
    path::{Path, PathBuf},
    process::{Child, Command, ExitStatus, Stdio},
    thread,
    time::{Duration, Instant},
};

use crate::outcome::Outcome;

/// The window tests' build of the app, which cargo builds with the feature `window-tests` for this test program.
const PROGRAM: &str = env!("CARGO_BIN_EXE_%%binary%%");

/// The variable naming the app's folder for its app data: the window tests' build opens only with it (src/main.rs).
const DATA: &str = "WINDOW_TESTS_DATA";

/// A process of the app this test started, with its app data in a test's folder; killed when dropped, if still running.
pub struct Launched {
    child: Child,
    /// Where the program's own error output goes, said when it ends before its window shows.
    errors: PathBuf,
}

impl Launched {
    /// Starts the window tests' build of the app with its app data in `app_data`, on `file` when one is given (as Windows
    /// opens a file with it); its error output goes to `errors`.
    pub fn start(app_data: &Path, errors: &Path, file: Option<&Path>) -> Outcome<Self> {
        let output = File::create(errors)?;
        let child = Command::new(PROGRAM)
            .args(file)
            .env(DATA, app_data)
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(output)
            .spawn()
            .map_err(|error| format!("{PROGRAM} did not start: {error}"))?;
        Ok(Self {
            child,
            errors: errors.to_path_buf(),
        })
    }

    /// The process's id, by which its windows are found.
    pub fn id(&self) -> u32 {
        self.child.id()
    }

    /// Ends the process at once, as the Task Manager does: nothing it would do on closing is done.
    pub fn kill(&mut self) -> Outcome {
        self.child.kill()?;
        self.child.wait()?;
        Ok(())
    }

    /// Whether it has ended, with an error saying so (and what it wrote) when it has.
    pub fn still_running(&mut self) -> Outcome {
        match self.child.try_wait()? {
            None => Ok(()),
            Some(status) => {
                let said = fs::read_to_string(&self.errors)
                    .unwrap_or_else(|error| format!("(what it wrote could not be read: {error})"));
                Err(format!("The app ended ({status}) before it was expected to: {}", said.trim()).into())
            }
        }
    }

    /// Waits up to `limit` for the process to end by itself, and says how it ended.
    pub fn ended(&mut self, limit: Duration) -> Outcome<ExitStatus> {
        let start = Instant::now();
        loop {
            if let Some(status) = self.child.try_wait()? {
                return Ok(status);
            }
            if start.elapsed() > limit {
                return Err(format!(
                    "The app was still running {} seconds after it was closed",
                    limit.as_secs()
                )
                .into());
            }
            thread::sleep(Duration::from_millis(100));
        }
    }
}

impl Drop for Launched {
    /// Kills the process (through the handle its start gave, so never another that took its id since) unless it has
    /// ended, and waits for it, so no window is left open.
    fn drop(&mut self) {
        if matches!(self.child.try_wait(), Ok(Some(_))) {
            return;
        }
        if let Err(error) = self.child.kill() {
            eprintln!("The app (process {}) could not be ended: {error}", self.child.id());
        }
        if let Err(error) = self.child.wait() {
            eprintln!("The app (process {}) was not waited for: {error}", self.child.id());
        }
    }
}
