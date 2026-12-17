use egui::{
    Align, CornerRadius, FontId, Label, Layout, PointerButton, RichText, Sense, Stroke, Ui, UiBuilder, Vec2,
    ViewportCommand, pos2,
};

use crate::{
    frame::{text_size::text_size_button, theme_button::theme_button, window_controls::window_controls},
    look::{fonts, palette::Palette},
    settings::{Settings, TextStep, Theme},
};

/// The title bar's height at the usual text size; it grows a little with the text.
pub const TITLE_BAR_HEIGHT: f32 = 40.0;

/// What the title bar's buttons asked for.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TitleBarChange {
    Theme(Theme),
    TextStep(TextStep),
}

/// The title bar's height at a text size.
#[must_use]
pub fn title_bar_height(settings: &Settings) -> f32 {
    TITLE_BAR_HEIGHT + (settings.text_factor() - 1.0).max(0.0) * 24.0
}

/// The window's title bar (the window has no system one): dragged by its empty room, double-clicked to maximise or
/// restore, with the app's mark and name at its start, then the text size, the theme and the window's own buttons
/// at its end. Shown inside the top panel; gives back what its buttons asked for.
pub fn title_bar(ui: &mut Ui, title: &str, settings: &Settings) -> Option<TitleBarChange> {
    let rect = ui.max_rect();
    let palette = Palette::current(ui.ctx());
    // First, so the buttons added after it are above it and take their own presses.
    let room = ui.interact(rect, ui.scope_id().with("title-bar"), Sense::click_and_drag());
    if room.double_clicked() {
        let maximised = ui.input(|input| input.viewport().maximized.unwrap_or(false));
        ui.send_viewport_cmd(ViewportCommand::Maximized(!maximised));
    } else if room.drag_started_by(PointerButton::Primary) {
        ui.send_viewport_cmd(ViewportCommand::StartDrag);
    }
    ui.painter().line_segment([rect.left_bottom(), rect.right_bottom()], Stroke::new(1.0, palette.line));

    ui.scope_builder(UiBuilder::new().max_rect(rect).layout(Layout::left_to_right(Align::Center)), |ui| {
        ui.add_space(14.0);
        mark(ui, &palette);
        ui.add_space(4.0);
        let size = ui.text_style_height(&egui::TextStyle::Body);
        let name = RichText::new(title).font(FontId::new(size, fonts::medium())).color(palette.ink);
        ui.add(Label::new(name).selectable(false));
    });

    let mut change = None;
    ui.scope_builder(UiBuilder::new().max_rect(rect).layout(Layout::right_to_left(Align::Center)), |ui| {
        ui.spacing_mut().item_spacing.x = 0.0;
        window_controls(ui);
        ui.add_space(10.0);
        ui.spacing_mut().item_spacing.x = 4.0;
        if let Some(theme) = theme_button(ui, settings.theme) {
            change = Some(TitleBarChange::Theme(theme));
        }
        if let Some(step) = text_size_button(ui, settings.text_scale) {
            change = Some(TitleBarChange::TextStep(step));
        }
    });
    change
}

/// The app's mark, as assets/icon.svg draws it: a ring and a dot on the accent.
fn mark(ui: &mut Ui, palette: &Palette) {
    let (rect, _) = ui.allocate_exact_size(Vec2::splat(20.0), Sense::hover());
    let painter = ui.painter();
    painter.rect_filled(rect, CornerRadius::same(5), palette.accent);
    let centre = pos2(rect.center().x, rect.center().y);
    painter.circle_stroke(centre, 4.9, Stroke::new(1.5, palette.accent_ink));
    painter.circle_filled(centre, 1.5, palette.accent_ink);
}
