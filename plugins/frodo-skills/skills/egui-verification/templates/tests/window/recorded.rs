// The recording itself: a window recorded gives a video that reads back with the window's shape, a length near the time
// recorded and a picture that is not blank, and its steps beside it.
use std::{fs, thread, time::Duration};

use uiautomation::types::ControlType;

use crate::{folder::Folder, outcome::Outcome, recording::read_back, words::CLOSE};

#[test]
#[ignore = "drives the real window"]
fn a_recording_of_the_window_reads_back_with_its_steps_beside_it() -> Outcome {
    let folder = Folder::new()?;
    let mut app = folder.launch()?;
    // Recording does not wait for the run to ask: started here, whatever the pace.
    app.record(app.handle())?;
    app.find(ControlType::Button, CLOSE)?;
    app.step("look at the first screen");
    let rect = app.rect()?;
    thread::sleep(Duration::from_secs(2));
    let path = app.stop_recording()?.ok_or("nothing was recorded")?;

    let video = read_back(&path)?;
    let shape = f64::from(video.width) / f64::from(video.height);
    let wanted = f64::from(rect.get_width()) / f64::from(rect.get_height());
    assert!((shape - wanted).abs() < 0.03, "{video:?} for a window of {rect}");
    assert!(video.colours > 1, "the picture is blank");
    assert!(
        video.length >= Duration::from_secs(2),
        "the video is {:?} long",
        video.length
    );
    let steps = fs::read_to_string(path.with_extension("steps.txt"))?;
    assert!(steps.contains("look at the first screen"), "the steps are {steps:?}");
    app.close()
}
