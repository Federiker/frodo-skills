// The pace of the tests' input. Fast by default (`mise run window`); at a person's pace when `WINDOW_TESTS_PACE` is
// `person` (`mise run window:slow`, `window:tour`): keys typed one by one, the mouse gliding to what it presses, and a
// pause after each step, so the one watching (or the recording, `recording/`) can follow. Read once.
use std::{env, sync::OnceLock, thread, time::Duration};

use uiautomation::{
    inputs::Mouse,
    types::{Point, Rect},
};

use crate::{app::App, outcome::Outcome};

/// The variable that sets the pace: `person` for a person's, anything else (or none) for fast.
const PACE: &str = "WINDOW_TESTS_PACE";

/// The time between one key and the next, in milliseconds.
const KEY_GAP: u64 = 75;

/// How long the mouse takes to glide to its target, in milliseconds.
const GLIDE: u64 = 450;

/// How long a test rests after each step.
const PAUSE: Duration = Duration::from_millis(900);

/// The pace of a person's.
#[derive(Clone, Copy)]
pub struct Pace {
    pub key_gap: u64,
    pub glide: u64,
    pub pause: Duration,
}

/// The pace asked for, or `None` for fast.
pub fn pace() -> Option<Pace> {
    static PACE_ASKED: OnceLock<Option<Pace>> = OnceLock::new();
    *PACE_ASKED.get_or_init(|| {
        (env::var(PACE).as_deref() == Ok("person")).then_some(Pace {
            key_gap: KEY_GAP,
            glide: GLIDE,
            pause: PAUSE,
        })
    })
}

/// Rests after a step, at the pace asked for.
pub fn rest() {
    if let Some(pace) = pace() {
        thread::sleep(pace.pause);
    }
}

impl App {
    /// Starts a step: says what it is (on the error output, and in the recording's steps) before it is done.
    pub fn step(&self, what: &str) {
        eprintln!("[{:.1?}] {what}", self.since_found());
        self.mark(what);
    }

    /// Glides the mouse to the middle of `rect` (an element's), so the one watching sees where the next press is, at a
    /// person's pace only. The mouse only moves, and only onto the window with it in front: a target that is not on
    /// the window or the screen (scrolled away) is left alone.
    pub fn glide_to(&self, rect: Rect) -> Outcome {
        let Some(pace) = pace() else { return Ok(()) };
        let middle = Point::new(
            rect.get_left() + rect.get_width() / 2,
            rect.get_top() + rect.get_height() / 2,
        );
        if self.on_window(middle).is_err() {
            return Ok(());
        }
        self.to_front()?;
        Mouse::new().move_time(pace.glide).move_to(&middle)?;
        thread::sleep(Duration::from_millis(150));
        Ok(())
    }

    /// Glides the mouse to `at` (on the window), at a person's pace only.
    pub fn glide_to_point(&self, at: Point) -> Outcome {
        self.glide_to(Rect::new(at.get_x(), at.get_y(), at.get_x(), at.get_y()))
    }
}
