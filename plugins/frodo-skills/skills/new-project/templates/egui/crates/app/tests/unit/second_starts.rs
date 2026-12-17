use std::{
    ffi::OsString,
    io,
    path::{Path, PathBuf},
    sync::atomic::{AtomicU32, Ordering},
};

use egui::ViewportCommand;
use egui_kittest::kittest::Queryable;

use super::support::{harness, wait_until, window_commands};
use crate::{APP_ID, Start, file_from_arguments, local_data_folder, start};

/// A user no other test (nor program) is, so that each test has its own instance.
fn unique_user() -> String {
    static NEXT: AtomicU32 = AtomicU32::new(0);
    format!("test-{}-{}", std::process::id(), NEXT.fetch_add(1, Ordering::SeqCst))
}

#[test]
fn the_file_is_the_first_argument_after_the_program() {
    let arguments = |list: &[&str]| list.iter().map(OsString::from).collect::<Vec<_>>();
    assert_eq!(
        file_from_arguments(arguments(&["%%name%%.exe", r"C:\Books\My notes.txt"])),
        Some(PathBuf::from(r"C:\Books\My notes.txt"))
    );
    assert_eq!(file_from_arguments(arguments(&["%%name%%.exe"])), None);
    assert_eq!(file_from_arguments(arguments(&["%%name%%.exe", ""])), None);
}

#[test]
fn the_local_folder_is_the_systems_with_the_apps_name() {
    let only = |name: &'static str, value: &'static str| {
        move |asked: &str| (asked == name).then(|| OsString::from(value))
    };
    assert_eq!(local_data_folder(only("LOCALAPPDATA", "L")).unwrap(), Path::new("L").join(APP_ID));
    assert_eq!(local_data_folder(only("XDG_DATA_HOME", "X")).unwrap(), Path::new("X").join(APP_ID));
    assert_eq!(
        local_data_folder(only("HOME", "H")).unwrap(),
        Path::new("H").join(".local").join("share").join(APP_ID)
    );
    assert!(local_data_folder(|_| None).is_err());
}

#[test]
fn a_user_the_system_cannot_name_leaves_the_app_running_alone() {
    let user: Result<String, io::Error> = Err(io::Error::other("no name"));
    assert!(matches!(start(user, None, || {}), Start::Alone(None)));
}

#[test]
fn a_second_start_hands_its_file_to_the_window_which_comes_forward() {
    let user = unique_user();
    let Start::Alone(Some(listening)) = start(Ok::<_, io::Error>(user.clone()), None, || {}) else {
        panic!("nothing was running, so this is the first");
    };
    assert!(matches!(
        start(Ok::<_, io::Error>(user), Some(Path::new("Keeper.txt")), || {}),
        Start::Handed
    ));
    let mut harness = harness();
    harness.state_mut().hear_second_starts(Some(listening));
    wait_until(&mut harness, "the window asked to come forward", |harness| {
        window_commands(harness).contains(&ViewportCommand::Focus)
    });
    harness.get_by_label("Opened Keeper.txt");
}
