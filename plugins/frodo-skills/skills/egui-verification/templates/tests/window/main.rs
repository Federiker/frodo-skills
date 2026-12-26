//! The tests that drive the real window, through Windows UI Automation (never in CI, each test `#[ignore]`d): the checks
//! only the real window can make, which the `egui_kittest` tests, with no window, cannot.
//!
//! Each test launches the window tests' build of the app (feature `window-tests`) with a new temporary folder for
//! everything it keeps, so the user's own data is never touched. It finds the window by the handle the app writes in
//! that folder, so no other window is looked at; finds the elements by their names (AccessKit gives egui's to UI
//! Automation), never by their place; and acts through their patterns (`Invoke`, `SelectionItem`, `Toggle`, `Window`,
//! `Transform`). Keys and the mouse are only for what no pattern reaches: they go only while the window has the
//! keyboard's focus, checked right before each burst, and the mouse only onto the window, away from the screen's
//! edges. The process launched is killed when its test ends, however it ends. They run one at a time: they share the
//! screen, the keyboard and the mouse.
#![cfg(windows)]
#![allow(
    dead_code,
    reason = "helpers no test uses yet: remove this line, and what is still unused, once the suite is written"
)]

mod app;
mod clipboard;
mod cost;
mod dialogue;
mod folder;
mod input;
mod keyboard;
mod launched;
mod layout;
mod mouse;
mod outcome;
mod pace;
mod place;
mod reading;
mod recording;
mod words;

mod frame;
mod idle;
mod languages;
mod names;
mod recorded;
mod tour;
