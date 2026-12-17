use std::time::{Duration, Instant};

/// How long one kind of frame not shown is counted, while it goes on, before the log is told again.
pub const AGAIN_AFTER: Duration = Duration::from_secs(60);

/// Keeps the log short while frames cannot be shown (each frame, while the screen is off): a kind is written when it
/// comes after another, and then once a minute at most while it goes on, with how many came meanwhile.
#[derive(Debug, Default)]
pub struct FramesNotShown {
    /// The last kind written, when, and how many of it came since.
    last: Option<(&'static str, Instant, u64)>,
}

impl FramesNotShown {
    /// A frame not shown, of a kind (and what was done about it): the entry to write, if one is due.
    pub fn note(&mut self, kind: &'static str, done: &str, now: Instant) -> Option<String> {
        match &mut self.last {
            Some((last, since, count)) if *last == kind => {
                *count += 1;
                if now.duration_since(*since) < AGAIN_AFTER {
                    return None;
                }
                let entry = format!("{count} more frames could not be shown: {kind}.");
                *since = now;
                *count = 0;
                Some(entry)
            }
            _ => {
                self.last = Some((kind, now, 0));
                Some(format!("A frame could not be shown: {kind}; {done}."))
            }
        }
    }
}
