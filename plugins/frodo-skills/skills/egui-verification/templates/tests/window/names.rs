// Every control a screen reader can reach has a name. Add each screen of the app to the test.
use uiautomation::{
    types::{ControlType, TreeScope, UIProperty},
    variants::Variant,
};

use crate::{app::App, folder::Folder, outcome::Outcome};

/// The kinds of element that must have a name.
const NAMED: [ControlType; 9] = [
    ControlType::Button,
    ControlType::CheckBox,
    ControlType::RadioButton,
    ControlType::Edit,
    ControlType::ComboBox,
    ControlType::Slider,
    ControlType::TabItem,
    ControlType::TreeItem,
    ControlType::ListItem,
];

/// Adds to `found` what is nameless on the screen shown, said under `page`.
fn check(app: &App, page: &str, found: &mut Vec<String>) -> Outcome {
    for kind in NAMED {
        let condition =
            app.automation()
                .create_property_condition(UIProperty::ControlType, Variant::from(kind as i32), None)?;
        for element in app.window().find_all(TreeScope::Descendants, &condition)? {
            if element.get_name()?.trim().is_empty() {
                found.push(format!("{page}: a {kind:?} at {}", element.get_bounding_rectangle()?));
            }
        }
    }
    Ok(())
}

#[test]
#[ignore = "drives the real window"]
fn every_control_has_a_name_a_screen_reader_can_say() -> Outcome {
    let folder = Folder::new()?;
    let mut app = folder.launch()?;
    app.find(ControlType::Button, crate::words::CLOSE)?;
    let mut found = Vec::new();
    check(&app, "The first screen", &mut found)?;
    app.close()?;
    assert!(found.is_empty(), "without a name:\n{}", found.join("\n"));
    Ok(())
}
