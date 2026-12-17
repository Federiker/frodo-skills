use egui::{Align2, Color32, CornerRadius, FontId, Response, Role, Sense, Stroke, StrokeKind, TextStyle, Ui, Vec2, WidgetInfo};

use crate::look::{palette::Palette, style::RADIUS};

/// A square button showing one Phosphor icon (`egui_phosphor::regular::…`). Its words are its name for screen
/// readers and the tests, and its tooltip. It grows with the text.
pub fn icon_button(ui: &mut Ui, icon: &str, words: &str) -> Response {
    let side = ui.text_style_height(&TextStyle::Button) + 14.0;
    let (rect, response) = ui.allocate_exact_size(Vec2::splat(side), Sense::click());
    let enabled = ui.is_enabled();
    response.widget_info(|| WidgetInfo::labeled(Role::Button, enabled, words));
    if ui.is_rect_visible(rect) {
        let palette = Palette::current(ui.ctx());
        let fill = if response.is_pointer_button_down_on() {
            palette.line
        } else if response.hovered() || response.has_focus() {
            palette.hover
        } else {
            Color32::TRANSPARENT
        };
        let radius = CornerRadius::same(RADIUS);
        ui.painter().rect_filled(rect, radius, fill);
        if response.has_focus() {
            ui.painter().rect_stroke(rect, radius, Stroke::new(2.0, palette.accent), StrokeKind::Inside);
        }
        let ink = if enabled { palette.ink } else { palette.muted };
        ui.painter().text(rect.center(), Align2::CENTER_CENTER, icon, FontId::proportional(side * 0.56), ink);
    }
    response.on_hover_text(words)
}
