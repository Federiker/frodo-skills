// The steps file beside a video: the time of each step's start (from the video's start) and its name, a line each, so
// a moment can be found. Each line is written at once, so a test that fails leaves its steps up to there.
use std::{
    fs::File,
    io::Write,
    path::Path,
    sync::Mutex,
    time::{Duration, Instant},
};

use crate::outcome::Outcome;

/// The steps of one recording.
pub struct Steps {
    file: Mutex<File>,
    start: Instant,
}

impl Steps {
    /// A new, empty steps file at `path`, its times counted from `start`.
    pub fn create(path: &Path, start: Instant) -> Outcome<Self> {
        Ok(Self {
            file: Mutex::new(File::create(path)?),
            start,
        })
    }

    /// Writes that the step `what` starts now.
    pub fn mark(&self, what: &str) {
        let line = format!("{} {what}\n", clock(self.start.elapsed()));
        // A lock held by a panicking thread still gives the file; a write that fails is told, not hidden.
        let mut file = self.file.lock().unwrap_or_else(std::sync::PoisonError::into_inner);
        if let Err(error) = file.write_all(line.as_bytes()) {
            eprintln!("A step could not be written to the steps file: {error}");
        }
    }
}

/// `minutes:seconds.milliseconds`, as a player shows the time.
fn clock(time: Duration) -> String {
    let millis = time.as_millis();
    format!("{:02}:{:02}.{:03}", millis / 60_000, millis / 1000 % 60, millis % 1000)
}
