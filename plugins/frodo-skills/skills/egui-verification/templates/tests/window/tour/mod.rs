// The tour: a walk through every screen of the app, at a person's pace and recorded when asked, so the owner can watch the
// whole app and cut a trailer from it. It checks only that each screen shows: what each does is tested elsewhere. A
// change that adds a screen adds its step; one file per area as it grows, each with both themes if the app has them.
use uiautomation::types::ControlType;

use crate::{folder::Folder, outcome::Outcome, words::FIELD};

#[test]
#[ignore = "drives the real window"]
fn the_first_screen() -> Outcome {
    let folder = Folder::new()?;
    let mut app = folder.launch()?;
    app.focus(ControlType::Edit, FIELD)?;
    app.type_text("Ada")?;
    app.close()
}
