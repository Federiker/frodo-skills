// The text as a screen reader gets it: UI Automation's Text pattern on the text field named `field`, which AccessKit gives. What
// Narrator and NVDA say is made of these: the text by character, word, line and paragraph at the caret, and the
// selection.
use uiautomation::{
    UIElement,
    patterns::UITextPattern,
    types::{ControlType, TextPatternRangeEndpoint, TextUnit, UIProperty},
};

use crate::{app::App, outcome::Outcome};

/// The most a test reads at once, in characters.
const MOST: i32 = 20_000;

impl App {
    fn text_pattern(&self, field: &str) -> Outcome<UITextPattern> {
        Ok(self
            .find(ControlType::Edit, field)?
            .get_pattern::<UITextPattern>()
            .map_err(|error| format!("the text has no Text pattern ({error})"))?)
    }

    /// The whole text of the field, as a screen reader can read it.
    pub fn read_all(&self, field: &str) -> Outcome<String> {
        Ok(self.text_pattern(field)?.get_document_range()?.get_text(MOST)?)
    }

    /// What is selected; empty when nothing is (the caret alone).
    pub fn read_selection(&self, field: &str) -> Outcome<String> {
        match self.text_pattern(field)?.get_selection()?.first() {
            Some(range) => Ok(range.get_text(MOST)?),
            None => Ok(String::new()),
        }
    }

    /// The character, word, line or paragraph the caret is in (the selection's start), as a screen reader says it when
    /// the caret moves.
    pub fn read_at_caret(&self, field: &str, unit: TextUnit) -> Outcome<String> {
        let selected = self.text_pattern(field)?.get_selection()?;
        let range = selected.first().ok_or("the text says no caret")?;
        range.move_endpoint_by_range(TextPatternRangeEndpoint::End, range, TextPatternRangeEndpoint::Start)?;
        range.expand_to_enclosing_unit(unit)?;
        Ok(range.get_text(MOST)?)
    }
}

/// A number UI Automation gives of an element (its level in a tree, its place among its siblings, how many they are).
pub fn number(element: &UIElement, property: UIProperty) -> Outcome<i32> {
    let value = element.get_property_value(property)?;
    let number: i32 = value.try_into()?;
    Ok(number)
}
