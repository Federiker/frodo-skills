// A drag as a hand makes it: the button goes down, the pointer travels in small steps, rests a moment and the button comes
// up. uiautomation goes over a short distance in one jump and lets go at once, which no program takes for a drag.
#![expect(unsafe_code, reason = "Windows' mouse has no safe calls")]

use std::{thread, time::Duration};

use uiautomation::{inputs::Mouse, types::Point};
use windows::Win32::UI::Input::KeyboardAndMouse::{
    INPUT, INPUT_0, INPUT_MOUSE, MOUSE_EVENT_FLAGS, MOUSEEVENTF_LEFTDOWN, MOUSEEVENTF_LEFTUP, MOUSEINPUT, SendInput,
};

use crate::outcome::Outcome;

/// How many steps a drag has, and how long each lasts.
const STEPS: i32 = 24;
const STEP: Duration = Duration::from_millis(25);
/// The moment the pointer rests, before it moves and before it lets go.
const REST: Duration = Duration::from_millis(150);

/// Presses the left button where the pointer is (`from`), moves to `to` and lets go, which it does whatever happens.
pub fn drag(from: Point, to: Point) -> Outcome {
    button(MOUSEEVENTF_LEFTDOWN)?;
    thread::sleep(REST);
    let moved = travel(from, to);
    thread::sleep(REST);
    button(MOUSEEVENTF_LEFTUP)?;
    moved
}

fn travel(from: Point, to: Point) -> Outcome {
    for step in 1..=STEPS {
        let along = |from: i32, to: i32| from + (to - from) * step / STEPS;
        Mouse::set_cursor_pos(&Point::new(
            along(from.get_x(), to.get_x()),
            along(from.get_y(), to.get_y()),
        ))?;
        thread::sleep(STEP);
    }
    Ok(())
}

fn button(flags: MOUSE_EVENT_FLAGS) -> Outcome {
    let pressed = [INPUT {
        r#type: INPUT_MOUSE,
        Anonymous: INPUT_0 {
            mi: MOUSEINPUT {
                dwFlags: flags,
                ..MOUSEINPUT::default()
            },
        },
    }];
    // SAFETY: the input is whole, and its size is what the call is told.
    let sent = unsafe { SendInput(&pressed, i32::try_from(size_of::<INPUT>())?) };
    if sent == 1 {
        Ok(())
    } else {
        Err("Windows did not take the mouse's button".into())
    }
}
