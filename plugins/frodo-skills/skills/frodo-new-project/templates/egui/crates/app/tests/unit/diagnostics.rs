use std::time::{Duration, Instant};

use eframe::{egui_wgpu::SurfaceErrorAction, wgpu::CurrentSurfaceTexture};
use jiff::Timestamp;

use crate::{
    diagnostics::{
        AGAIN_AFTER, CrashLog, FramesNotShown, LOG_LIMIT, LOG_NAME, OLD_LOG_NAME, panic_entry, panic_message,
        record_panics, surface_status_handler,
    },
    native_options,
};

fn at(text: &str) -> Timestamp {
    text.parse().unwrap()
}

fn read(log: &CrashLog) -> String {
    std::fs::read_to_string(log.path()).unwrap_or_default()
}

#[test]
fn the_log_is_made_in_its_folder_and_each_entry_added_with_its_time() {
    let folder = tempfile::tempdir().unwrap();
    let log = CrashLog::in_folder(&folder.path().join("%%identifier%%"));
    assert_eq!(log.path(), folder.path().join("%%identifier%%").join(LOG_NAME));
    log.write(at("2026-12-15T13:11:08.707Z"), "%%title%% 0.1.0 started.")
        .unwrap();
    log.write(at("2026-12-15T13:12:13Z"), "%%title%% closed.").unwrap();
    assert_eq!(
        read(&log),
        "2026-12-15T13:11:08Z %%title%% 0.1.0 started.\n2026-12-15T13:12:13Z %%title%% closed.\n"
    );
}

#[test]
fn a_log_grown_too_large_starts_again_and_keeps_the_one_before() {
    let folder = tempfile::tempdir().unwrap();
    let log = CrashLog::in_folder(folder.path());
    std::fs::write(log.path(), vec![b'x'; usize::try_from(LOG_LIMIT).unwrap()]).unwrap();
    std::fs::write(folder.path().join(OLD_LOG_NAME), "older").unwrap();
    log.write(at("2026-12-15T13:11:08Z"), "%%title%% closed.").unwrap();
    assert_eq!(read(&log), "2026-12-15T13:11:08Z %%title%% closed.\n");
    let old = std::fs::metadata(folder.path().join(OLD_LOG_NAME)).unwrap();
    assert_eq!(old.len(), LOG_LIMIT, "the one before, in place of the older");
}

#[test]
fn noting_writes_now() {
    let folder = tempfile::tempdir().unwrap();
    let log = CrashLog::in_folder(folder.path());
    let before = Timestamp::now();
    log.note("%%title%% closed.");
    let text = read(&log);
    let (time, entry) = text.trim_end().split_once(' ').unwrap();
    assert_eq!(entry, "%%title%% closed.");
    assert!(at(time) >= before.round(jiff::Unit::Second).unwrap() - jiff::SignedDuration::from_secs(1));
}

#[test]
fn a_log_that_cannot_be_written_says_so() {
    let folder = tempfile::tempdir().unwrap();
    // A file where its folder should be.
    std::fs::write(folder.path().join("taken"), "").unwrap();
    let log = CrashLog::in_folder(&folder.path().join("taken"));
    assert!(log.write(at("2026-12-15T13:11:08Z"), "%%title%% closed.").is_err());
    log.note("%%title%% closed.");
}

#[test]
fn a_panic_tells_its_words_whatever_it_gave() {
    let words: Box<dyn std::any::Any + Send> = Box::new("the surface was lost");
    assert_eq!(panic_message(words.as_ref()), "the surface was lost");
    let owned: Box<dyn std::any::Any + Send> = Box::new(String::from("wgpu error: device lost"));
    assert_eq!(panic_message(owned.as_ref()), "wgpu error: device lost");
    let other: Box<dyn std::any::Any + Send> = Box::new(7_u8);
    assert_eq!(panic_message(other.as_ref()), "(it gave no words)");
}

#[test]
fn a_panics_entry_says_where_and_indents_its_backtrace() {
    let entry = panic_entry(
        Some("main"),
        "wgpu error: device lost",
        Some("src/run.rs:12:5"),
        "   0: %%snake%%::run\n\n   1: main  \n",
    );
    assert_eq!(
        entry,
        "Panic on main, at src/run.rs:12:5: wgpu error: device lost\n       0: %%snake%%::run\n       1: main"
    );
    assert_eq!(
        panic_entry(None, "no", None, ""),
        "Panic on a thread with no name, at an unknown place: no"
    );
}

#[test]
fn a_panic_is_written_in_the_log() {
    let folder = tempfile::tempdir().unwrap();
    let log = CrashLog::in_folder(folder.path());
    record_panics(log.clone());
    let ended = std::thread::Builder::new()
        .name("logged-panic".to_owned())
        .spawn(|| panic!("the surface was lost"))
        .unwrap()
        .join();
    // Back to the standard hook, for the other tests.
    drop(std::panic::take_hook());
    assert!(ended.is_err());
    let text = read(&log);
    assert!(text.contains("Panic on logged-panic, at "), "{text}");
    assert!(text.contains(": the surface was lost\n"), "{text}");
}

#[test]
fn frames_not_shown_are_written_once_a_minute_at_most_while_they_go_on() {
    let mut frames = FramesNotShown::default();
    let start = Instant::now();
    assert_eq!(
        frames.note("the surface timed out", "the frame was skipped", start),
        Some("A frame could not be shown: the surface timed out; the frame was skipped.".to_owned())
    );
    for second in 1..60 {
        assert_eq!(
            frames.note(
                "the surface timed out",
                "the frame was skipped",
                start + Duration::from_secs(second)
            ),
            None
        );
    }
    assert_eq!(
        frames.note("the surface timed out", "the frame was skipped", start + AGAIN_AFTER),
        Some("60 more frames could not be shown: the surface timed out.".to_owned())
    );
    assert_eq!(
        frames.note(
            "the surface was lost",
            "the surface was made again",
            start + AGAIN_AFTER
        ),
        Some("A frame could not be shown: the surface was lost; the surface was made again.".to_owned())
    );
}

#[test]
fn the_surface_handler_does_as_eframes_and_writes_the_log() {
    let folder = tempfile::tempdir().unwrap();
    let log = CrashLog::in_folder(folder.path());
    let handler = surface_status_handler(log.clone());
    assert!(matches!(
        handler(&CurrentSurfaceTexture::Occluded),
        SurfaceErrorAction::SkipFrame
    ));
    assert!(matches!(
        handler(&CurrentSurfaceTexture::Timeout),
        SurfaceErrorAction::SkipFrame
    ));
    assert!(matches!(
        handler(&CurrentSurfaceTexture::Outdated),
        SurfaceErrorAction::Reconfigure
    ));
    assert!(matches!(
        handler(&CurrentSurfaceTexture::Lost),
        SurfaceErrorAction::RecreateSurface
    ));
    assert!(matches!(
        handler(&CurrentSurfaceTexture::Validation),
        SurfaceErrorAction::SkipFrame
    ));
    let text = read(&log);
    for words in [
        "the window is hidden; the frame was skipped.",
        "the surface timed out; the frame was skipped.",
        "the surface is out of date; the surface was configured again.",
        "the surface was lost; the surface was made again.",
        "the surface reported a validation error; the frame was skipped.",
    ] {
        assert!(text.contains(words), "{words} in {text}");
    }
}

#[test]
fn the_window_writes_its_frames_not_shown_when_it_has_a_log() {
    let folder = tempfile::tempdir().unwrap();
    let log = CrashLog::in_folder(folder.path());
    let options = native_options(Some(&log));
    (options.wgpu_options.on_surface_status)(&CurrentSurfaceTexture::Timeout);
    assert!(read(&log).contains("the surface timed out"));

    // Without one, eframe's own handling.
    let options = native_options(None);
    assert!(matches!(
        (options.wgpu_options.on_surface_status)(&CurrentSurfaceTexture::Lost),
        SurfaceErrorAction::RecreateSurface
    ));
}
