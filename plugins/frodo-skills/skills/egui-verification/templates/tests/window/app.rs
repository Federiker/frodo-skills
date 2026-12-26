// The launched app's window, through Windows UI Automation: found by the handle the app gives, its elements found
// by their names (AccessKit gives egui's to UI Automation) and acted on through their patterns. Nothing outside the
// window is read or acted on. Each wait says what it waited for and how long it took, which a failing test shows.
use std::{
    fs,
    path::Path,
    process::ExitStatus,
    thread,
    time::{Duration, Instant},
};

use uiautomation::{
    UIAutomation, UIElement,
    patterns::{UIInvokePattern, UIRangeValuePattern, UISelectionItemPattern, UITogglePattern},
    types::{ControlType, Handle, ToggleState, TreeScope, UIProperty},
    variants::Variant,
};

use crate::{launched::Launched, outcome::Outcome, pace::rest, recording::Recording};

/// How long an element may take to show, or a change to come.
const PATIENCE: Duration = Duration::from_secs(15);

/// How long the window may take to show: a debug build, perhaps while the computer is busy building.
const LAUNCH: Duration = Duration::from_secs(30);

/// How often a wait looks again.
const POLL: Duration = Duration::from_millis(100);

/// UI Automation's "element not available" (`UIA_E_ELEMENTNOTAVAILABLE`).
const GONE: i32 = i32::from_ne_bytes(0x8004_0201_u32.to_ne_bytes());

/// How long a control must keep its name before it is acted on.
const STEADY: Duration = Duration::from_millis(50);

/// The launched app and its window.
pub struct App {
    /// The recording of the window, if one is wanted: declared first, so it ends first, while the window is still there.
    recording: Option<Recording>,
    automation: UIAutomation,
    window: UIElement,
    handle: isize,
    launched: Launched,
    /// When the window was found, from which the waits are timed.
    found: Instant,
}

impl App {
    /// Starts the app with its app data in `app_data` and waits for its window: by the handle the window tests' build
    /// writes there (`window-<process id>`), so no other window is looked at, and checked to be the process's own.
    pub fn launch(app_data: &Path, errors: &Path, file: Option<&Path>) -> Outcome<Self> {
        let automation = UIAutomation::new()?;
        let mut launched = Launched::start(app_data, errors, file)?;
        let told = app_data.join(format!("window-{}", launched.id()));
        let start = Instant::now();
        let handle = loop {
            launched.still_running()?;
            // The file may be read while it is being written: what is not yet a number is read again.
            if let Some(handle) = fs::read_to_string(&told)
                .ok()
                .and_then(|text| text.trim().parse::<isize>().ok())
            {
                break handle;
            }
            if start.elapsed() > LAUNCH {
                return Err(format!("The app's window did not show within {} seconds", LAUNCH.as_secs()).into());
            }
            thread::sleep(POLL);
        };
        let window = automation.element_from_handle(Handle::from(handle))?;
        let owner = window.get_process_id()?;
        if owner != launched.id() || window.get_control_type()? != ControlType::Window {
            return Err(format!("the window {handle} is not the launched app's (process {owner})").into());
        }
        eprintln!("The window showed after {:?}.", start.elapsed());
        let mut app = Self {
            recording: None,
            automation,
            window,
            handle,
            launched,
            found: Instant::now(),
        };
        if Recording::wanted() {
            app.record(handle)?;
        }
        Ok(app)
    }

    /// Starts recording the window (to `tmp/window-videos/`, named after the running test) if it is not.
    pub fn record(&mut self, handle: isize) -> Outcome {
        if self.recording.is_none() {
            self.recording = Some(Recording::start(handle)?);
        }
        Ok(())
    }

    /// The window's handle, which the recording captures.
    pub fn handle(&self) -> isize {
        self.handle
    }

    /// Ends the recording and finalises its file; says where it is.
    pub fn stop_recording(&mut self) -> Outcome<Option<std::path::PathBuf>> {
        self.recording.take().map(Recording::stop).transpose()
    }

    /// Notes in the recording's steps that a step starts, if one is being made.
    pub fn mark(&self, what: &str) {
        if let Some(recording) = &self.recording {
            recording.mark(what);
        }
    }

    /// How long since the window was found.
    pub fn since_found(&self) -> Duration {
        self.found.elapsed()
    }

    pub fn automation(&self) -> &UIAutomation {
        &self.automation
    }

    /// The window's own element.
    pub fn window(&self) -> &UIElement {
        &self.window
    }

    /// The window's element of the kind `kind` named `name`, as it is now.
    pub fn query(&self, kind: ControlType, name: &str) -> Outcome<Option<UIElement>> {
        let condition = self.automation.create_and_condition(
            self.automation
                .create_property_condition(UIProperty::Name, Variant::from(name), None)?,
            self.automation
                .create_property_condition(UIProperty::ControlType, Variant::from(kind as i32), None)?,
        )?;
        Ok(self
            .window
            .find_all(TreeScope::Descendants, &condition)?
            .into_iter()
            .next())
    }

    /// The window's first element of the kind `kind` whose name `like` accepts (a name with a number or a date in it),
    /// once it shows; `what` says what it is.
    pub fn find_like(&self, kind: ControlType, what: &str, like: impl Fn(&str) -> bool) -> Outcome<UIElement> {
        let condition =
            self.automation
                .create_property_condition(UIProperty::ControlType, Variant::from(kind as i32), None)?;
        self.until(what, || {
            for element in self.window.find_all(TreeScope::Descendants, &condition)? {
                if like(&element.get_name()?) {
                    return Ok(Some(element));
                }
            }
            Ok(None)
        })
    }

    /// The window's elements of the kind `kind` named one of `names`, their names in the window's order.
    pub fn in_order(&self, kind: ControlType, names: &[&str]) -> Outcome<Vec<String>> {
        let mut any = self.automation.create_false_condition()?;
        for name in names {
            let this = self
                .automation
                .create_property_condition(UIProperty::Name, Variant::from(*name), None)?;
            any = self.automation.create_or_condition(any, this)?;
        }
        let condition = self.automation.create_and_condition(
            any,
            self.automation
                .create_property_condition(UIProperty::ControlType, Variant::from(kind as i32), None)?,
        )?;
        self.window
            .find_all(TreeScope::Descendants, &condition)?
            .iter()
            .map(|element| Ok(element.get_name()?))
            .collect()
    }

    /// The names of the elements of the kind `kind` within `element`, in the window's order.
    pub fn names_in(&self, element: &UIElement, kind: ControlType) -> Outcome<Vec<String>> {
        let condition =
            self.automation
                .create_property_condition(UIProperty::ControlType, Variant::from(kind as i32), None)?;
        element
            .find_all(TreeScope::Descendants, &condition)?
            .iter()
            .map(|found| Ok(found.get_name()?))
            .collect()
    }

    /// The window's element of the kind `kind` named `name`, once it shows.
    pub fn find(&self, kind: ControlType, name: &str) -> Outcome<UIElement> {
        self.until(&format!("the {kind:?} “{name}” to show"), || self.query(kind, name))
    }

    /// Waits until no element of the kind `kind` is named `name`.
    pub fn gone(&self, kind: ControlType, name: &str) -> Outcome {
        self.until(&format!("the {kind:?} “{name}” to go"), || {
            Ok(self.query(kind, name)?.is_none().then_some(()))
        })
    }

    /// The element of the kind `kind` named `name`, once it shows and can be used (a dialogue's buttons may wait
    /// for their work).
    fn usable(&self, kind: ControlType, name: &str) -> Outcome<UIElement> {
        self.until(&format!("the {kind:?} “{name}” to be usable"), || {
            match self.query(kind, name)? {
                Some(found) if found.is_enabled()? => Ok(Some(found)),
                _ => Ok(None),
            }
        })
    }

    /// Acts with `act` on the element of the kind `kind` named `name` through its pattern called `pattern`, once it
    /// can be used. egui names an element anew when what is before it changes: one gone between being found and being
    /// acted on (nothing was done to it) is found again.
    pub fn act(
        &self,
        kind: ControlType,
        name: &str,
        pattern: &str,
        act: impl Fn(&UIElement) -> uiautomation::Result<()>,
    ) -> Outcome {
        let start = Instant::now();
        loop {
            let element = self.usable(kind, name)?;
            // egui may give this one's place to another when what is drawn above changes: it is acted on once it has
            // stayed as it is for a frame or two.
            thread::sleep(STEADY);
            if element.get_name().is_ok_and(|now| now != name) && start.elapsed() < PATIENCE {
                continue;
            }
            let done = element
                .get_bounding_rectangle()
                .map_err(Into::into)
                .and_then(|rect| self.glide_to(rect))
                .and_then(|()| {
                    act(&element).map_err(|error| match error.code() {
                        GONE => error.into(),
                        _ => missing(name, pattern, &error),
                    })
                });
            match done {
                Ok(()) => break,
                Err(error) => {
                    let gone = is_gone(error.as_ref());
                    // A pattern missing from an element that has gone, or that the element never had.
                    let away = gone || element.get_control_type().is_err() || element.get_name().is_err();
                    if (!away && start.elapsed() > Duration::from_secs(2)) || start.elapsed() > PATIENCE {
                        return Err(error);
                    }
                    eprintln!("“{name}” is looked for again: {error}");
                    thread::sleep(POLL);
                }
            }
        }
        rest();
        Ok(())
    }

    /// Presses the button named `name`, once it can be pressed, through its Invoke pattern.
    pub fn invoke(&self, name: &str) -> Outcome {
        self.step(&format!("press {name}"));
        self.act(ControlType::Button, name, "Invoke", |element| {
            element.get_pattern::<UIInvokePattern>()?.invoke()
        })
    }

    /// Chooses the element of the kind `kind` named `name` (a radio button, a tab, a button that stays chosen), once it
    /// can be chosen, through its `SelectionItem` pattern.
    pub fn select(&self, kind: ControlType, name: &str) -> Outcome {
        self.step(&format!("choose {name}"));
        self.act(kind, name, "SelectionItem", |element| {
            element.get_pattern::<UISelectionItemPattern>()?.select()
        })
    }

    /// Presses the element of the kind `kind` named `name` that stays pressed (a button that shows what is chosen, a
    /// check box), once it can be pressed, through its Toggle pattern.
    pub fn toggle(&self, kind: ControlType, name: &str) -> Outcome {
        self.step(&format!("toggle {name}"));
        self.act(kind, name, "Toggle", |element| {
            element.get_pattern::<UITogglePattern>()?.toggle()
        })
    }

    /// Sets the slider named `name` to `value` (a stop slider's place, from 0), once it can be set, through its
    /// `RangeValue` pattern, as a screen reader does.
    pub fn set_slider(&self, name: &str, value: f64) -> Outcome {
        self.step(&format!("set {name} to {value}"));
        self.act(ControlType::Slider, name, "RangeValue", |slider| {
            slider.get_pattern::<UIRangeValuePattern>()?.set_value(value)
        })
    }

    /// The value of the slider named `name` (a stop slider's place, from 0), through its `RangeValue` pattern.
    pub fn slider(&self, name: &str) -> Outcome<f64> {
        let slider = self.find(ControlType::Slider, name)?;
        Ok(slider
            .get_pattern::<UIRangeValuePattern>()
            .map_err(|error| missing(name, "RangeValue", &error))?
            .get_value()?)
    }

    /// Whether the button named `name` that stays pressed (a section shown) is pressed, through its Toggle pattern.
    pub fn pressed(&self, name: &str) -> Outcome<bool> {
        let button = self.find(ControlType::Button, name)?;
        Ok(button
            .get_pattern::<UITogglePattern>()
            .map_err(|error| missing(name, "Toggle", &error))?
            .get_toggle_state()?
            == ToggleState::On)
    }

    /// Whether the element of the kind `kind` named `name` is chosen.
    pub fn selected(&self, kind: ControlType, name: &str) -> Outcome<bool> {
        let element = self.find(kind, name)?;
        Ok(element
            .get_pattern::<UISelectionItemPattern>()
            .map_err(|error| missing(name, "SelectionItem", &error))?
            .is_selected()?)
    }

    /// Gives the keyboard's focus to the element of the kind `kind` named `name`, through UI Automation (AccessKit's
    /// Focus), which brings the window in front.
    pub fn focus(&self, kind: ControlType, name: &str) -> Outcome {
        self.step(&format!("focus {name}"));
        let element = self.find(kind, name)?;
        self.glide_to(element.get_bounding_rectangle()?)?;
        element.set_focus()?;
        self.until(&format!("the {kind:?} “{name}” to have the focus"), || {
            Ok(element.has_keyboard_focus()?.then_some(()))
        })?;
        rest();
        Ok(())
    }

    /// The process's id.
    pub fn id(&self) -> u32 {
        self.launched.id()
    }

    /// Ends the app at once, as the Task Manager does.
    pub fn kill(&mut self) -> Outcome {
        self.step("end the process");
        self.launched.kill()
    }

    /// Closes the window with its own Close, and checks that the app ended well.
    pub fn close(&mut self) -> Outcome {
        self.invoke(crate::words::CLOSE)?;
        let ended = self.ended()?;
        if ended.success() {
            Ok(())
        } else {
            Err(format!("The app ended with {ended}").into())
        }
    }

    /// Checks that the process is still running: its window was not closed.
    pub fn running(&mut self) -> Outcome {
        self.launched.still_running()
    }

    /// Waits until the process has ended by itself (its window closed), and says how it ended.
    pub fn ended(&mut self) -> Outcome<ExitStatus> {
        self.launched.ended(PATIENCE)
    }

    /// [`App::ended`], for a process with work to finish once its window has gone: waits up to `patience`.
    pub fn ended_within(&mut self, patience: Duration) -> Outcome<ExitStatus> {
        self.launched.ended(patience)
    }

    /// Waits until the window itself has gone, whether or not the process has ended.
    pub fn window_gone(&self) -> Outcome {
        self.until("the window to go", || {
            Ok(self
                .automation
                .element_from_handle(Handle::from(self.handle))
                .is_err()
                .then_some(()))
        })
    }

    /// Waits until `look` finds something, looking again until it has waited too long; `what` says what was waited
    /// for.
    pub fn until<T>(&self, what: &str, look: impl Fn() -> Outcome<Option<T>>) -> Outcome<T> {
        self.within(PATIENCE, what, look)
    }

    /// Says what the window shows, for a wait that failed: each element with a name, by its kind, and what has the focus.
    fn say_what_shows(&self) {
        let Ok(every) = self
            .automation
            .create_true_condition()
            .and_then(|all| self.window.find_all(TreeScope::Descendants, &all))
        else {
            eprintln!("What the window shows could not be read.");
            return;
        };
        let shown: Vec<String> = every
            .iter()
            .filter_map(|element| {
                let name = element.get_name().ok().filter(|name| !name.is_empty())?;
                let focused = element.has_keyboard_focus().is_ok_and(|focused| focused);
                Some(format!(
                    "{:?} “{name}”{}",
                    element.get_control_type().ok()?,
                    if focused { " (focused)" } else { "" }
                ))
            })
            .collect();
        eprintln!("The window shows: {}", shown.join(", "));
        if matches!(self.in_front(), Ok(false)) {
            eprintln!("The app's window is not the one in front.");
        }
    }

    /// [`App::until`], for long work (an export, a conversion): waits up to `patience`.
    pub fn within<T>(&self, patience: Duration, what: &str, look: impl Fn() -> Outcome<Option<T>>) -> Outcome<T> {
        let start = Instant::now();
        loop {
            // An element that goes while it is read is looked for again.
            let looked = match look() {
                Err(error) if is_gone(error.as_ref()) => None,
                other => other?,
            };
            if let Some(found) = looked {
                eprintln!(
                    "[{:.1?}] Waited {:.1?} for {what}.",
                    self.found.elapsed(),
                    start.elapsed()
                );
                return Ok(found);
            }
            if start.elapsed() > patience {
                self.say_what_shows();
                return Err(format!("Waited {} seconds for {what}", patience.as_secs()).into());
            }
            thread::sleep(POLL);
        }
    }
}

/// Whether the error is an element that is there no more.
fn is_gone(error: &(dyn std::error::Error + 'static)) -> bool {
    error
        .downcast_ref::<uiautomation::Error>()
        .is_some_and(|error| error.code() == GONE)
}

/// Why an element named `name` could not be acted on through its pattern `kind`: UI Automation gives none when the
/// element has not got it.
fn missing(name: &str, kind: &str, error: &uiautomation::Error) -> Box<dyn std::error::Error> {
    format!("“{name}” has no {kind} pattern ({error})").into()
}
