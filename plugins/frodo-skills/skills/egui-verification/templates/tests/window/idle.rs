// While nothing changes, the app does nothing: its processor time over a while, in front and minimised.
use std::{thread, time::Duration};

use uiautomation::types::{ControlType, WindowVisualState};

use crate::{app::App, folder::Folder, outcome::Outcome};

/// How long the app is let settle first, and how long it is then watched.
const SETTLE: Duration = Duration::from_secs(8);
const WATCH: Duration = Duration::from_secs(10);

/// The most of one processor it may use, in hundredths. With a caret blinking in a text, allow for the blink.
const LIMIT: f64 = 2.0;

/// Checks what the app uses over [`WATCH`]. Nothing is asked of the window meanwhile: UI Automation's questions are
/// work of their own.
fn rests(app: &App, what: &str) -> Outcome {
    thread::sleep(SETTLE);
    let before = app.cost()?;
    thread::sleep(WATCH);
    let after = app.cost()?;
    let used = after.processor.saturating_sub(before.processor);
    let share = used.as_secs_f64() / WATCH.as_secs_f64() * 100.0;
    eprintln!("{what}: {share:.1}% of a processor, {:.0} MB.", after.memory);
    if share < LIMIT {
        Ok(())
    } else {
        Err(format!("{what}, the app used {share:.1}% of a processor while nothing changed (at most {LIMIT}%)").into())
    }
}

#[test]
#[ignore = "drives the real window"]
fn the_first_screen_costs_nothing_while_nothing_changes_nor_does_the_window_minimised() -> Outcome {
    let folder = Folder::new()?;
    let mut app = folder.launch()?;
    app.find(ControlType::Button, crate::words::CLOSE)?;
    rests(&app, "In front")?;
    app.set_state(WindowVisualState::Minimized)?;
    app.becomes(WindowVisualState::Minimized)?;
    rests(&app, "Minimised")?;
    app.set_state(WindowVisualState::Normal)?;
    app.becomes(WindowVisualState::Normal)?;
    app.close()
}
