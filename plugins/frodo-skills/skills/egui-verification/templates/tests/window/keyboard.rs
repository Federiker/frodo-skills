// Keys sent as a keyboard sends them: with their place on it, and the arrows, Home, End, Page Up and Down, Insert and
// Delete marked as their own keys. uiautomation leaves that mark out, which makes them the number pad's: with Num Lock on,
// Windows then takes Shift away from them, and nothing is selected.
#![expect(unsafe_code, reason = "Windows' keyboard has no safe calls")]

use std::{thread, time::Duration};

use uiautomation::inputs::{Keyboard, Parser};
use windows::Win32::UI::Input::KeyboardAndMouse::{
    HOT_KEY_MODIFIERS, INPUT, INPUT_0, INPUT_KEYBOARD, KEYBD_EVENT_FLAGS, KEYBDINPUT, KEYEVENTF_EXTENDEDKEY,
    KEYEVENTF_KEYUP, KEYEVENTF_UNICODE, MAPVK_VK_TO_VSC, MapVirtualKeyW, RegisterHotKey, SendInput, UnregisterHotKey,
    VIRTUAL_KEY, VK_DELETE, VK_DOWN, VK_END, VK_HOME, VK_INSERT, VK_LEFT, VK_LWIN, VK_NEXT, VK_PRIOR, VK_RIGHT, VK_UP,
    VkKeyScanW,
};

use crate::outcome::Outcome;

/// The keys apart from the number pad's.
const APART: [VIRTUAL_KEY; 11] = [
    VK_LEFT, VK_RIGHT, VK_UP, VK_DOWN, VK_HOME, VK_END, VK_PRIOR, VK_NEXT, VK_INSERT, VK_DELETE, VK_LWIN,
];

/// Sends `keys` (uiautomation's notation: `{ctrl}{alt}i`, `{shift}({down})`) to the window in front, `gap` milliseconds
/// between them.
pub fn send(keys: &str, gap: u64) -> Outcome {
    for input in Parser::new(false).parse_input(keys)? {
        let burst: Vec<INPUT> = input
            .create_inputs()?
            .iter()
            .map(|made| {
                // SAFETY: uiautomation makes keyboard inputs alone here.
                let key = unsafe { made.Anonymous.ki };
                placed(key.wVk.0, key.wScan, key.dwFlags.0)
            })
            .collect();
        let each = if gap == 0 { burst.len().max(1) } else { 1 };
        for some in burst.chunks(each) {
            // SAFETY: the inputs are whole, and their size is what the call is told.
            let sent = unsafe { SendInput(some, i32::try_from(size_of::<INPUT>())?) };
            if usize::try_from(sent)? != some.len() {
                return Err("Windows did not take the keys".into());
            }
            thread::sleep(Duration::from_millis(gap));
        }
    }
    Ok(())
}

/// The key `virtual_key` with its place and its mark; a character sent as itself (no virtual key) stays as it is.
fn placed(virtual_key: u16, scan: u16, flags: u32) -> INPUT {
    let key = VIRTUAL_KEY(virtual_key);
    let (scan, extended) = if virtual_key == 0 {
        (scan, KEYBD_EVENT_FLAGS(0))
    } else {
        // SAFETY: a call with plain values.
        let place = unsafe { MapVirtualKeyW(u32::from(virtual_key), MAPVK_VK_TO_VSC) };
        let mark = if APART.contains(&key) {
            KEYEVENTF_EXTENDEDKEY
        } else {
            KEYBD_EVENT_FLAGS(0)
        };
        (u16::try_from(place).unwrap_or_default(), mark)
    };
    input(key.0, scan, KEYBD_EVENT_FLAGS(flags) | extended)
}

const fn input(virtual_key: u16, scan: u16, flags: KEYBD_EVENT_FLAGS) -> INPUT {
    INPUT {
        r#type: INPUT_KEYBOARD,
        Anonymous: INPUT_0 {
            ki: KEYBDINPUT {
                wVk: VIRTUAL_KEY(virtual_key),
                wScan: scan,
                dwFlags: flags,
                time: 0,
                dwExtraInfo: 0,
            },
        },
    }
}

/// Types `text`, `gap` milliseconds between the keys: by the keys the user's keyboard has for it, and what needs `AltGr`
/// there (the square brackets and @ of an Italian keyboard, which uiautomation presses without it) as the character
/// itself.
pub fn write(text: &str, gap: u64) -> Outcome {
    let keyboard = Keyboard::new().interval(gap);
    let mut plain = String::new();
    for character in text.chars() {
        if by_alt_gr(character) {
            keyboard.send_text(&std::mem::take(&mut plain))?;
            for unit in character.encode_utf16(&mut [0; 2]) {
                let keys = [KEYEVENTF_UNICODE, KEYEVENTF_UNICODE | KEYEVENTF_KEYUP].map(|flags| input(0, *unit, flags));
                // SAFETY: the inputs are whole, and their size is what the call is told.
                let sent = unsafe { SendInput(&keys, i32::try_from(size_of::<INPUT>())?) };
                if usize::try_from(sent)? != keys.len() {
                    return Err("Windows did not take the character".into());
                }
            }
            thread::sleep(Duration::from_millis(gap));
        } else {
            plain.push(character);
        }
    }
    Ok(keyboard.send_text(&plain)?)
}

/// Whether the keyboard has `character` with Ctrl or Alt held (`AltGr` is both).
fn by_alt_gr(character: char) -> bool {
    const CTRL_OR_ALT: i16 = 0x600;
    u16::try_from(u32::from(character)).is_ok_and(|unit| {
        // SAFETY: a call with a plain value.
        let key = unsafe { VkKeyScanW(unit) };
        key != -1 && key & CTRL_OR_ALT != 0
    })
}

/// Whether another program keeps `key` with `modifiers` for itself on the whole system (a graphics card's overlay takes
/// Alt+F10), so that no window is ever given it.
pub fn taken(modifiers: HOT_KEY_MODIFIERS, key: VIRTUAL_KEY) -> bool {
    const TRIED: i32 = 1;
    // SAFETY: a hot key of this thread, with plain values, given back at once.
    unsafe {
        let free = RegisterHotKey(None, TRIED, modifiers, u32::from(key.0)).is_ok();
        !(free && UnregisterHotKey(None, TRIED).is_ok())
    }
}
