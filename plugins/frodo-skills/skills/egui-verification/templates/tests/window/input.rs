// Keys and the mouse, for what no pattern reaches (typing in the editor, Ctrl+Alt+I, Alt+F4, a drag): sent only while
// the launched window has the keyboard's focus, so is the window in front, checked again right before each burst. A
// burst of keys is one call to the system, which nothing else's input can come between.
use std::{thread, time::Duration};

use uiautomation::{
    UIElement,
    inputs::{Mouse, get_screen_size},
    patterns::UIWindowPattern,
    types::{ControlType, Point, Rect, TreeScope, UIProperty, WindowVisualState},
    variants::Variant,
};

use crate::{
    app::App,
    outcome::Outcome,
    pace::{pace, rest},
};

/// How far in from the screen's edges the mouse may go, so it never reaches a taskbar or another program's bar there.
const SCREEN_MARGIN: i32 = 72;

/// How long the window may take to come in front, or to see the mouse where it was put.
const SETTLE: Duration = Duration::from_millis(300);

impl App {
    /// Whether the window has the keyboard's focus: one of its own elements says so (its window, or the element
    /// focused in it, which AccessKit marks only while the window is focused).
    pub fn in_front(&self) -> Outcome<bool> {
        let focused =
            self.automation()
                .create_property_condition(UIProperty::HasKeyboardFocus, Variant::from(true), None)?;
        Ok(!self.window().find_all(TreeScope::Subtree, &focused)?.is_empty())
    }

    /// Brings the window in front (through UI Automation's focus, on the window alone) and checks that it came: the
    /// test stops with an error when it did not, before any key or the mouse is sent.
    pub fn to_front(&self) -> Outcome {
        if self.in_front()? {
            return Ok(());
        }
        self.window().set_focus()?;
        thread::sleep(SETTLE);
        if !self.in_front()? {
            // Windows does not let the tests put a window in front while the user's own is: the app's comes back in
            // front from the taskbar, as at a click there.
            let window = self.window().get_pattern::<UIWindowPattern>()?;
            let before = window.get_window_visual_state()?;
            window.set_window_visual_state(WindowVisualState::Minimized)?;
            thread::sleep(SETTLE);
            window.set_window_visual_state(before)?;
            thread::sleep(SETTLE);
        }
        if self.in_front()? {
            Ok(())
        } else {
            Err("The app's window did not come in front, so the test stops before sending keys or the mouse".into())
        }
    }

    /// Sends `keys` (uiautomation's notation: `{ctrl}{alt}i`, `{alt}{F4}`) to the window, in front.
    pub fn keys(&self, keys: &str) -> Outcome {
        self.step(&format!("keys {keys}"));
        self.to_front()?;
        crate::keyboard::send(keys, key_gap())?;
        rest();
        Ok(())
    }

    /// Types `text` (its characters alone) into the window, in front.
    pub fn type_text(&self, text: &str) -> Outcome {
        self.step(&format!("type “{text}”"));
        self.to_front()?;
        crate::keyboard::write(text, key_gap())?;
        rest();
        Ok(())
    }

    /// Presses the left button at `from` in the window and lets it go at `to`, moving there in small steps, the window
    /// in front: `from` must be on the window, and `to` on it or well inside the screen.
    pub fn drag(&self, from: Point, to: Point) -> Outcome {
        self.step(&format!("drag from {from} to {to}"));
        self.on_window(from)?;
        // A drag that widens the window ends outside it; one in a maximised window may end at the screen's edge.
        self.on_window(to).or_else(|_| on_screen(to))?;
        self.to_front()?;
        self.glide_to_point(from)?;
        Mouse::set_cursor_pos(&from)?;
        thread::sleep(SETTLE);
        self.to_front()?;
        crate::mouse::drag(from, to)?;
        thread::sleep(SETTLE);
        rest();
        Ok(())
    }

    /// Double-clicks the left button at `at`, on the window, in front.
    pub fn double_click(&self, at: Point) -> Outcome {
        self.step(&format!("double-click at {at}"));
        self.on_window(at)?;
        self.to_front()?;
        self.glide_to_point(at)?;
        Mouse::set_cursor_pos(&at)?;
        thread::sleep(SETTLE);
        self.to_front()?;
        // Quick enough for egui's double-click (0.3 seconds between the clicks): uiautomation waits 0.2 between them.
        Mouse::new().move_time(0).interval(10).double_click(&at)?;
        thread::sleep(SETTLE);
        rest();
        Ok(())
    }

    /// Clicks the middle of the element with the mouse, for what no pattern reaches (a list's box, a row of a tree).
    pub fn click_named(&self, kind: ControlType, name: &str) -> Outcome {
        let element = self.find(kind, name)?;
        self.click(&element, false)
    }

    /// Clicks the left button once in the middle of `element`, or the right one (its menu) when `right`: only for what
    /// has no pattern (a place in the text, a context menu), the window in front.
    pub fn click(&self, element: &UIElement, right: bool) -> Outcome {
        let rect = element.get_bounding_rectangle()?;
        self.click_at(
            Point::new(
                rect.get_left() + rect.get_width() / 2,
                rect.get_top() + rect.get_height() / 2,
            ),
            right,
        )
    }

    /// Clicks the left button once at `at`, on the window, or the right one when `right`.
    pub fn click_at(&self, at: Point, right: bool) -> Outcome {
        self.step(&format!("{}click at {at}", if right { "right-" } else { "" }));
        self.on_window(at)?;
        self.to_front()?;
        self.glide_to_point(at)?;
        Mouse::set_cursor_pos(&at)?;
        thread::sleep(SETTLE);
        self.to_front()?;
        let mouse = Mouse::new().move_time(0);
        if right {
            mouse.right_click(&at)?;
        } else {
            mouse.click(&at)?;
        }
        thread::sleep(SETTLE);
        rest();
        Ok(())
    }

    /// Checks that `point` is on the window (its edges included) and well inside the screen; a maximised window fills
    /// the room the system's bars leave, so anywhere on it will do.
    pub(crate) fn on_window(&self, point: Point) -> Outcome {
        if self.state()? != WindowVisualState::Maximized {
            on_screen(point)?;
        }
        let rect = self.rect()?;
        if inside(&rect, point) {
            Ok(())
        } else {
            Err(format!("{point} is not on the app's window ({rect}): the mouse is not sent there").into())
        }
    }
}

/// The gap between keys: none when fast, a person's when the pace is.
fn key_gap() -> u64 {
    pace().map_or(0, |pace| pace.key_gap)
}

/// Checks that `point` is well inside the main screen, away from the bars at its edges.
fn on_screen(point: Point) -> Outcome {
    let (width, height) = get_screen_size()?;
    let screen = Rect::new(
        SCREEN_MARGIN,
        SCREEN_MARGIN,
        width - SCREEN_MARGIN,
        height - SCREEN_MARGIN,
    );
    if inside(&screen, point) {
        Ok(())
    } else {
        Err(format!("{point} is too near the screen's edge ({width} by {height}): the mouse is not sent there").into())
    }
}

/// Whether `point` is in `rect`, its edges included.
fn inside(rect: &Rect, point: Point) -> bool {
    (rect.get_left()..=rect.get_right()).contains(&point.get_x())
        && (rect.get_top()..=rect.get_bottom()).contains(&point.get_y())
}
