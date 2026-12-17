use egui::{
    Color32, Pos2, Rect, Response, Role, Sense, Stroke, Ui, Vec2, ViewportCommand, WidgetInfo, pos2, vec2,
};

use crate::look::palette::Palette;

/// The width of each window button, as Windows 11 draws its own.
pub const CONTROL_WIDTH: f32 = 46.0;

/// Windows 11's red behind the close button.
const CLOSE_RED: Color32 = Color32::from_rgb(0xc4, 0x2b, 0x1c);

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Control {
    Minimise,
    Maximise,
    Restore,
    Close,
}

/// The window's own minimise, maximise (or restore) and close, drawn as Windows 11 draws its own, the full height of
/// the title bar. Laid out right to left: close first.
pub fn window_controls(ui: &mut Ui) {
    let maximised = ui.input(|input| input.viewport().maximized.unwrap_or(false));
    if control(ui, Control::Close).clicked() {
        ui.send_viewport_cmd(ViewportCommand::Close);
    }
    let size = if maximised { Control::Restore } else { Control::Maximise };
    if control(ui, size).clicked() {
        ui.send_viewport_cmd(ViewportCommand::Maximized(!maximised));
    }
    if control(ui, Control::Minimise).clicked() {
        ui.send_viewport_cmd(ViewportCommand::Minimized(true));
    }
}

fn control(ui: &mut Ui, control: Control) -> Response {
    let height = ui.available_height();
    let (rect, response) = ui.allocate_exact_size(vec2(CONTROL_WIDTH, height), Sense::click());
    let words = match control {
        Control::Minimise => "%%minimizeWord%%",
        Control::Maximise => "%%maximizeWord%%",
        Control::Restore => "Restore",
        Control::Close => "Close",
    };
    response.widget_info(|| WidgetInfo::labeled(Role::Button, true, words));
    if ui.is_rect_visible(rect) {
        let palette = Palette::current(ui.ctx());
        let pressed = response.is_pointer_button_down_on();
        let (fill, ink) = match (control, response.hovered() || response.has_focus(), pressed) {
            (Control::Close, true, false) => (CLOSE_RED, Color32::WHITE),
            (Control::Close, true, true) => (CLOSE_RED.gamma_multiply(0.9), Color32::WHITE),
            (_, true, false) => (palette.ink.gamma_multiply(0.08), palette.ink),
            (_, true, true) => (palette.ink.gamma_multiply(0.13), palette.ink),
            (_, false, _) => (Color32::TRANSPARENT, palette.ink),
        };
        ui.painter().rect_filled(rect, 0.0, fill);
        paint_glyph(ui, control, rect.center(), Stroke::new(1.0, ink));
    }
    response.on_hover_text(words)
}

/// The glyph, ten points across, on whole points so its one-point lines stay sharp.
fn paint_glyph(ui: &Ui, control: Control, centre: Pos2, stroke: Stroke) {
    let painter = ui.painter();
    let centre = centre.round();
    let half = 5.0;
    match control {
        Control::Minimise => {
            painter.line_segment([pos2(centre.x - half, centre.y), pos2(centre.x + half, centre.y)], stroke);
        }
        Control::Maximise => {
            let square = Rect::from_center_size(centre, Vec2::splat(2.0 * half));
            painter.rect_stroke(square, 1.0, stroke, egui::StrokeKind::Inside);
        }
        Control::Restore => {
            let front = Rect::from_min_size(pos2(centre.x - half, centre.y - half + 2.0), Vec2::splat(8.0));
            painter.rect_stroke(front, 1.0, stroke, egui::StrokeKind::Inside);
            let back = [
                pos2(centre.x - half + 2.0, centre.y - half + 2.0),
                pos2(centre.x - half + 2.0, centre.y - half),
                pos2(centre.x + half, centre.y - half),
                pos2(centre.x + half, centre.y + half - 2.0),
                pos2(centre.x + half - 2.0, centre.y + half - 2.0),
            ];
            painter.add(egui::Shape::line(back.to_vec(), stroke));
        }
        Control::Close => {
            painter.line_segment([centre + vec2(-half, -half), centre + vec2(half, half)], stroke);
            painter.line_segment([centre + vec2(-half, half), centre + vec2(half, -half)], stroke);
        }
    }
}
