// The window's state, place and size: through its Window and Transform patterns (the system's own, for a window), in
// the screen's pixels as UI Automation gives them to the tests (a program that does not follow the display's scale,
// as the tests are not, gets the points egui draws in).
use uiautomation::{
    patterns::{UITransformPattern, UIWindowPattern},
    types::{Rect, WindowVisualState},
};

use crate::{app::App, outcome::Outcome};

/// How far an edge may be from where it was asked to go, in pixels: the system rounds the window's own.
const SLACK: i32 = 6;

impl App {
    /// The window's state: normal, maximised or minimised.
    pub fn state(&self) -> Outcome<WindowVisualState> {
        Ok(self
            .window()
            .get_pattern::<UIWindowPattern>()?
            .get_window_visual_state()?)
    }

    /// Puts the window in `state`, as the system's own commands do (the taskbar's, for one).
    pub fn set_state(&self, state: WindowVisualState) -> Outcome {
        self.window()
            .get_pattern::<UIWindowPattern>()?
            .set_window_visual_state(state)?;
        Ok(())
    }

    /// Waits until the window is in `state`.
    pub fn becomes(&self, state: WindowVisualState) -> Outcome {
        self.until(&format!("the window to be {state:?}"), || {
            Ok((self.state()? == state).then_some(()))
        })
    }

    /// The window's place and size on the screen.
    pub fn rect(&self) -> Outcome<Rect> {
        Ok(self.window().get_bounding_rectangle()?)
    }

    /// Puts the window's top left corner at `left`, `top` and makes it `width` by `height`, and gives its rectangle
    /// once it is there. Resizing through UI Automation from a
    /// program that does not follow the display's scale (as the tests do not), the system stops at the window's
    /// smallest size scaled twice: ask for more than that (at 125%, 1.25 times it). Its edges, as a person drags them,
    /// reach the smallest size itself.
    pub fn put(&self, left: i32, top: i32, width: i32, height: i32) -> Outcome<Rect> {
        let transform = self.window().get_pattern::<UITransformPattern>()?;
        transform.move_to(f64::from(left), f64::from(top))?;
        transform.resize(f64::from(width), f64::from(height))?;
        self.comes_to(Rect::new(left, top, left + width, top + height))
    }

    /// Waits until the window is at `wanted`, each edge within a few pixels, and gives its rectangle; says where it is
    /// when it does not come.
    pub fn comes_to(&self, wanted: Rect) -> Outcome<Rect> {
        self.until(&format!("the window to be at {wanted}"), || {
            let rect = self.rect()?;
            Ok(same(rect, wanted).is_ok().then_some(rect))
        })
        .map_err(|error| {
            let at = self
                .rect()
                .map_or_else(|failed| failed.to_string(), |rect| rect.to_string());
            format!("{error}: it is at {at}").into()
        })
    }
}

/// Checks that `rect` is `expected`, each edge within a few pixels.
pub fn same(rect: Rect, expected: Rect) -> Outcome {
    let near = |value: i32, wanted: i32| (value - wanted).abs() <= SLACK;
    let close = near(rect.get_left(), expected.get_left())
        && near(rect.get_top(), expected.get_top())
        && near(rect.get_right(), expected.get_right())
        && near(rect.get_bottom(), expected.get_bottom());
    if close {
        Ok(())
    } else {
        Err(format!("the window is at {rect}, not {expected}").into())
    }
}
