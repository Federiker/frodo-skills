// Windows' own file dialogues, opened by the app over its window: found by their titles within the window, so no other
// program's is touched, and driven through their patterns by the identifiers Windows gives their parts, which are the
// same in every language.
use std::path::Path;

use uiautomation::{
    UIElement,
    patterns::{UIInvokePattern, UIValuePattern, UIWindowPattern},
    types::{ControlType, TreeScope, UIProperty},
    variants::Variant,
};

use crate::{app::App, outcome::Outcome, pace::rest};

/// The field a name is typed in: the Save dialogue's, the Open dialogue's and the folder dialogue's.
const FIELDS: [&str; 3] = ["1001", "1148", "1152"];

/// The button that agrees (Save, Open, Select folder), and Cancel.
const AGREE: &str = "1";
const CANCEL: &str = "2";

/// An open file dialogue.
pub struct FileDialogue<'app> {
    app: &'app App,
    element: UIElement,
    title: String,
}

impl App {
    /// The file dialogue titled `title` that the app opened, once it shows: its own, checked by its process.
    pub fn file_dialogue(&self, title: &str) -> Outcome<FileDialogue<'_>> {
        let element = self.find(ControlType::Window, title)?;
        if element.get_process_id()? != self.id() {
            return Err(format!("the dialogue “{title}” is not the launched app's").into());
        }
        Ok(FileDialogue {
            app: self,
            element,
            title: title.to_owned(),
        })
    }
}

impl FileDialogue<'_> {
    /// Gives `path`, whole, and agrees; the dialogue goes.
    pub fn choose(self, path: &Path) -> Outcome {
        self.give(&path.display().to_string())
    }

    /// Gives several files of one folder at once, as a person who picked them all; the dialogue goes.
    pub fn choose_all(self, paths: &[&Path]) -> Outcome {
        let quoted: Vec<String> = paths.iter().map(|path| format!("\"{}\"", path.display())).collect();
        self.give(&quoted.join(" "))
    }

    /// Cancels it; the dialogue goes.
    pub fn cancel(self) -> Outcome {
        self.app.step(&format!("cancel “{}”", self.title));
        match self.part(&[ControlType::Button], CANCEL)? {
            Some(cancel) => cancel.get_pattern::<UIInvokePattern>()?.invoke()?,
            None => self.element.get_pattern::<UIWindowPattern>()?.close()?,
        }
        self.app.gone(ControlType::Window, &self.title)
    }

    /// What its name field holds: the name a Save dialogue proposes.
    pub fn name(&self) -> Outcome<String> {
        Ok(self.field()?.get_pattern::<UIValuePattern>()?.get_value()?)
    }

    fn give(self, name: &str) -> Outcome {
        self.app.step(&format!("give “{}” {name}", self.title));
        self.field()?.get_pattern::<UIValuePattern>()?.set_value(name)?;
        rest();
        // The Open dialogue's Open is a split button when it has several ways to open.
        self.part(&[ControlType::Button, ControlType::SplitButton], AGREE)?
            .ok_or("the dialogue has no button that agrees")?
            .get_pattern::<UIInvokePattern>()?
            .invoke()?;
        self.app.gone(ControlType::Window, &self.title)?;
        rest();
        Ok(())
    }

    /// The field the name goes in, once the dialogue has filled itself.
    fn field(&self) -> Outcome<UIElement> {
        self.app.until("the dialogue's name field", || {
            for id in FIELDS {
                if let Some(field) = self.part(&[ControlType::Edit], id)? {
                    return Ok(Some(field));
                }
            }
            Ok(None)
        })
    }

    /// The dialogue's part of one of the kinds `kinds` with Windows' identifier `id`.
    fn part(&self, kinds: &[ControlType], id: &str) -> Outcome<Option<UIElement>> {
        let automation = self.app.automation();
        let mut any = automation.create_false_condition()?;
        for kind in kinds {
            let this =
                automation.create_property_condition(UIProperty::ControlType, Variant::from(*kind as i32), None)?;
            any = automation.create_or_condition(any, this)?;
        }
        let condition = automation.create_and_condition(
            automation.create_property_condition(UIProperty::AutomationId, Variant::from(id), None)?,
            any,
        )?;
        Ok(self
            .element
            .find_all(TreeScope::Descendants, &condition)?
            .into_iter()
            .next())
    }
}
