// Another keyboard layout in the app's window, for its accents and AltGr: loaded for the test, asked of the window as
// Windows asks it when the user changes the language, and the one before put back when the test ends. Keys go by their
// place on the keyboard (their scan codes), which is what a layout reads.
#![expect(unsafe_code, reason = "Windows' keyboard layouts have no safe calls")]

use std::{thread, time::Duration};

use windows::{
    Win32::{
        Foundation::{HWND, LPARAM, WPARAM},
        UI::{
            Input::KeyboardAndMouse::{
                GetKeyboardLayout, GetKeyboardLayoutList, HKL, INPUT, INPUT_0, INPUT_KEYBOARD, KEYBD_EVENT_FLAGS,
                KEYBDINPUT, KEYEVENTF_EXTENDEDKEY, KEYEVENTF_KEYUP, KEYEVENTF_SCANCODE, KLF_NOTELLSHELL,
                LoadKeyboardLayoutW, SendInput, UnloadKeyboardLayout, VIRTUAL_KEY,
            },
            WindowsAndMessaging::{GetWindowThreadProcessId, PostMessageW, WM_INPUTLANGCHANGEREQUEST},
        },
    },
    core::HSTRING,
};

use crate::{app::App, outcome::Outcome};

/// How long the window may take to change its layout.
const SETTLE: Duration = Duration::from_millis(500);

/// A key by its place on the keyboard: its scan code (set 1), which every layout reads its own way.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Place(pub u16);

/// Keys held while another is pressed.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Held {
    None,
    Shift,
    Ctrl,
    /// `AltGr`: the right Alt, which Windows gives as Ctrl and Alt together on a layout that has it.
    AltGr,
}

/// A layout in the app's window; the one before comes back when this goes.
pub struct Layout {
    window: HWND,
    loaded: HKL,
    before: HKL,
    /// Whether the user had it already: then it stays.
    users_own: bool,
}

/// The layouts loaded now.
fn loaded_now() -> Vec<HKL> {
    // SAFETY: asked first how many there are, then given room for as many.
    unsafe {
        let mut layouts = vec![HKL::default(); usize::try_from(GetKeyboardLayoutList(None)).unwrap_or_default()];
        GetKeyboardLayoutList(Some(&mut layouts));
        layouts
    }
}

impl App {
    /// Gives the window the keyboard layout `id` (Windows' eight digits: `0000040c` French, `00000407` German,
    /// `00000410` Italian, `0000040d` Hebrew, `00000401` Arabic, `00000415` Polish (Programmers)).
    pub fn layout(&self, id: &str) -> Outcome<Layout> {
        self.step(&format!("keyboard layout {id}"));
        let window = HWND(self.handle() as *mut _);
        let had = loaded_now();
        // SAFETY: the window is the launched app's own, found by the handle it wrote; the calls take it and plain values.
        let (loaded, before) = unsafe {
            let before = GetKeyboardLayout(GetWindowThreadProcessId(window, None));
            (LoadKeyboardLayoutW(&HSTRING::from(id), KLF_NOTELLSHELL)?, before)
        };
        let layout = Layout {
            window,
            loaded,
            before,
            users_own: had.contains(&loaded),
        };
        self.to_front()?;
        layout.ask(loaded)?;
        self.until("the window to have the layout", || {
            // SAFETY: as above.
            let now = unsafe { GetKeyboardLayout(GetWindowThreadProcessId(window, None)) };
            Ok((now == loaded).then_some(()))
        })?;
        thread::sleep(SETTLE);
        Ok(layout)
    }

    /// Presses the key at `place`, with `held`, the window in front.
    pub fn press(&self, place: Place, held: Held) -> Outcome {
        self.step(&format!("key {:#04x} with {held:?}", place.0));
        self.to_front()?;
        let holding: Option<(u16, KEYBD_EVENT_FLAGS)> = match held {
            Held::None => None,
            Held::Shift => Some((0x2a, KEYBD_EVENT_FLAGS(0))),
            Held::Ctrl => Some((0x1d, KEYBD_EVENT_FLAGS(0))),
            Held::AltGr => Some((0x38, KEYEVENTF_EXTENDEDKEY)),
        };
        let mut keys = Vec::new();
        if let Some((scan, flags)) = holding {
            keys.push(key(scan, flags));
        }
        keys.push(key(place.0, KEYBD_EVENT_FLAGS(0)));
        keys.push(key(place.0, KEYEVENTF_KEYUP));
        if let Some((scan, flags)) = holding {
            keys.push(key(scan, flags | KEYEVENTF_KEYUP));
        }
        // SAFETY: the inputs are whole, and their size is what the call is told.
        let sent = unsafe { SendInput(&keys, i32::try_from(size_of::<INPUT>())?) };
        if usize::try_from(sent)? != keys.len() {
            return Err("Windows did not take the keys".into());
        }
        thread::sleep(Duration::from_millis(60));
        Ok(())
    }
}

/// A key going down, or up with `KEYEVENTF_KEYUP`.
fn key(scan: u16, flags: KEYBD_EVENT_FLAGS) -> INPUT {
    INPUT {
        r#type: INPUT_KEYBOARD,
        Anonymous: INPUT_0 {
            ki: KEYBDINPUT {
                wVk: VIRTUAL_KEY(0),
                wScan: scan,
                dwFlags: KEYEVENTF_SCANCODE | flags,
                time: 0,
                dwExtraInfo: 0,
            },
        },
    }
}

impl Layout {
    /// Asks the window for `layout`, as Windows does when the user changes the language.
    fn ask(&self, layout: HKL) -> Outcome {
        // SAFETY: a message with plain values to the launched app's own window.
        unsafe {
            PostMessageW(
                Some(self.window),
                WM_INPUTLANGCHANGEREQUEST,
                WPARAM(0),
                LPARAM(layout.0 as isize),
            )?;
        }
        Ok(())
    }
}

impl Drop for Layout {
    fn drop(&mut self) {
        if let Err(error) = self.ask(self.before) {
            eprintln!("The keyboard layout before could not be asked for: {error}");
        }
        thread::sleep(SETTLE);
        // Only one the test brought: a layout the user has stays.
        if !self.users_own {
            // SAFETY: the handle is the one Windows gave when the layout was loaded.
            if let Err(error) = unsafe { UnloadKeyboardLayout(self.loaded) } {
                eprintln!("The test's keyboard layout could not be taken off: {error}");
            }
        }
    }
}
