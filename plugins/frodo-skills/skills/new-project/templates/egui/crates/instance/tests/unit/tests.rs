mod hand_over;
mod message;
mod names;

use std::{
    sync::atomic::{AtomicU32, Ordering},
    thread,
    time::{Duration, Instant},
};

use crate::{Handed, Listening};

/// A socket name no other test (nor program) has.
fn unique() -> String {
    static NEXT: AtomicU32 = AtomicU32::new(0);
    format!(
        "%%name%%-instance-test.{}.{}.instance",
        std::process::id(),
        NEXT.fetch_add(1, Ordering::SeqCst)
    )
}

/// What `listening` is handed, waited for up to ten seconds, until `count` have come.
fn heard(listening: &Listening, count: usize) -> Vec<Handed> {
    let until = Instant::now() + Duration::from_secs(10);
    let mut all = Vec::new();
    while all.len() < count && Instant::now() < until {
        all.extend(listening.take());
        thread::sleep(Duration::from_millis(10));
    }
    all
}
