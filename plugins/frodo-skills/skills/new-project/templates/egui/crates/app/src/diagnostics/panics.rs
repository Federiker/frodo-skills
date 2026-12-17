use std::{any::Any, backtrace::Backtrace};

use crate::diagnostics::CrashLog;

/// Records every panic in the log (on which thread, why, where, and the backtrace), then lets the standard hook print
/// it on the standard error as before. For the whole program: the app's `run` calls it once.
pub fn record_panics(log: CrashLog) {
    let standard = std::panic::take_hook();
    std::panic::set_hook(Box::new(move |info| {
        let place = info
            .location()
            .map(|location| format!("{}:{}:{}", location.file(), location.line(), location.column()));
        let thread = std::thread::current();
        let entry = panic_entry(
            thread.name(),
            &panic_message(info.payload()),
            place.as_deref(),
            &Backtrace::force_capture().to_string(),
        );
        log.note(&entry);
        standard(info);
    }));
}

/// What a panic said: its words, when it gave words.
#[must_use]
pub fn panic_message(payload: &(dyn Any + Send)) -> String {
    payload
        .downcast_ref::<&str>()
        .map(|words| (*words).to_owned())
        .or_else(|| payload.downcast_ref::<String>().cloned())
        .unwrap_or_else(|| "(it gave no words)".to_owned())
}

/// A panic's entry in the log: its first line says on which thread, why and where; the backtrace follows, indented.
#[must_use]
pub fn panic_entry(thread: Option<&str>, message: &str, place: Option<&str>, backtrace: &str) -> String {
    let thread = thread.unwrap_or("a thread with no name");
    let place = place.unwrap_or("an unknown place");
    let mut entry = format!("Panic on {thread}, at {place}: {message}");
    for line in backtrace.lines().filter(|line| !line.trim().is_empty()) {
        entry.push_str("\n    ");
        entry.push_str(line.trim_end());
    }
    entry
}
