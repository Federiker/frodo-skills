use egui::{Button, Context, Key, KeyboardShortcut, Modifiers, Popup, PopupCloseBehavior, RichText, Ui};
use egui_phosphor::regular::TEXT_AA;

use crate::{
    settings::{TextStep, is_last_step},
    widgets::icon_button,
};

const LARGER: KeyboardShortcut = KeyboardShortcut::new(Modifiers::COMMAND, Key::Plus);
const LARGER_TOO: KeyboardShortcut = KeyboardShortcut::new(Modifiers::COMMAND, Key::Equals);
const SMALLER: KeyboardShortcut = KeyboardShortcut::new(Modifiers::COMMAND, Key::Minus);
const RESET: KeyboardShortcut = KeyboardShortcut::new(Modifiers::COMMAND, Key::Num0);

/// The text's size: a button that opens its steps under it (a press elsewhere or Escape closes them). Gives back the
/// step chosen, if any.
pub fn text_size_button(ui: &mut Ui, scale: u16) -> Option<TextStep> {
    let button = icon_button(ui, TEXT_AA, &format!("Text size: {scale}%"));
    let mut chosen = None;
    Popup::from_toggle_button_response(&button)
        .close_behavior(PopupCloseBehavior::CloseOnClickOutside)
        .show(|ui| {
            ui.horizontal(|ui| {
                chosen = chosen.or(step_button(ui, scale, TextStep::Smaller, "A−", "Smaller text"));
                ui.label(RichText::new(format!("{scale}%")).strong());
                chosen = chosen.or(step_button(ui, scale, TextStep::Larger, "A+", "Larger text"));
                chosen = chosen.or(step_button(ui, scale, TextStep::Reset, "Reset", "The usual text size"));
            });
        });
    chosen
}

/// A step's button; at the last step it stays, but does nothing.
fn step_button(ui: &mut Ui, scale: u16, step: TextStep, text: &str, words: &str) -> Option<TextStep> {
    let last = is_last_step(scale, step);
    let response = ui.add_enabled(!last, Button::new(text)).on_hover_text(words);
    response.clicked().then_some(step)
}

/// The step the keyboard asks for, from anywhere: Ctrl and + (or =), - or 0. The keys are taken, so the step must
/// be made.
#[must_use]
pub fn text_step_from_keys(ctx: &Context) -> Option<TextStep> {
    ctx.input_mut(|input| {
        if input.consume_shortcut(&LARGER) || input.consume_shortcut(&LARGER_TOO) {
            Some(TextStep::Larger)
        } else if input.consume_shortcut(&SMALLER) {
            Some(TextStep::Smaller)
        } else if input.consume_shortcut(&RESET) {
            Some(TextStep::Reset)
        } else {
            None
        }
    })
}
