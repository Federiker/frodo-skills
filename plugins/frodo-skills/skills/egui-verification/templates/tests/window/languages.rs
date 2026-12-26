// The keyboard's language changed while the app is open: the window goes on answering (a hidden window of wgpu's OpenGL
// backend once stopped it for good), and the layout's own letters are typed.
use uiautomation::{patterns::UIValuePattern, types::ControlType};

use crate::{
    folder::Folder,
    layout::{Held, Place},
    outcome::Outcome,
    words::FIELD,
};

/// French (France).
const FRENCH: &str = "0000040c";

/// The key right of P, which is the French circumflex, waiting for its letter; and E.
const DEAD_CIRCUMFLEX: Place = Place(0x1a);
const E: Place = Place(0x12);

#[test]
#[ignore = "drives the real window"]
fn a_french_keyboards_dead_key_types_its_letter_and_the_window_goes_on() -> Outcome {
    let folder = Folder::new()?;
    let mut app = folder.launch()?;
    app.focus(ControlType::Edit, FIELD)?;
    let french = app.layout(FRENCH)?;
    app.press(DEAD_CIRCUMFLEX, Held::None)?;
    app.press(E, Held::None)?;
    app.until("ê in the field", || {
        let field = app.find(ControlType::Edit, FIELD)?;
        Ok((field.get_pattern::<UIValuePattern>()?.get_value()? == "ê").then_some(()))
    })?;
    drop(french);
    app.close()
}
