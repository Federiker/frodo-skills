//! The crash log: what went wrong in the app, kept on this computer to be sent along with a report.

mod crash_log;
mod frames_not_shown;
mod panics;
mod surface;

pub use crash_log::{CrashLog, LOG_LIMIT, LOG_NAME, OLD_LOG_NAME};
pub use frames_not_shown::{AGAIN_AFTER, FramesNotShown};
pub use panics::{panic_entry, panic_message, record_panics};
pub use surface::{SurfaceStatusHandler, action_words, status_words, surface_status_handler};
