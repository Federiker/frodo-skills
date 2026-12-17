use egui::{CursorIcon, Rect, ResizeDirection, Sense, Ui, ViewportCommand, pos2};

/// How far in from the window's edge a press resizes it.
const EDGE: f32 = 5.0;
/// The corners' grips, larger than the edges', so a corner is easy to catch.
const CORNER: f32 = 12.0;

/// The window's edges and corners, which resize it (a window with no system frame has none of its own). Added last,
/// so they are above the screen; none while the window is maximised.
pub fn resize_grips(ui: &Ui) {
    if ui.input(|input| input.viewport().maximized.unwrap_or(false)) {
        return;
    }
    let window = ui.ctx().content_rect();
    for (index, (direction, grip, cursor)) in grips(window).into_iter().enumerate() {
        let response = ui.interact(grip, ui.scope_id().with(("resize", index)), Sense::drag());
        if response.hovered() || response.dragged() {
            ui.ctx().set_cursor_icon(cursor);
        }
        if response.drag_started() {
            ui.send_viewport_cmd(ViewportCommand::BeginResize(direction));
        }
    }
}

/// Each grip: where it resizes from, its area, and the pointer over it. Corners first, so they win over the edges.
#[must_use]
pub fn grips(window: Rect) -> [(ResizeDirection, Rect, CursorIcon); 8] {
    let (left, right, top, bottom) = (window.left(), window.right(), window.top(), window.bottom());
    let corner = |x: f32, y: f32| Rect::from_center_size(pos2(x, y), egui::Vec2::splat(2.0 * CORNER));
    [
        (ResizeDirection::NorthWest, corner(left, top), CursorIcon::ResizeNorthWest),
        (ResizeDirection::NorthEast, corner(right, top), CursorIcon::ResizeNorthEast),
        (ResizeDirection::SouthWest, corner(left, bottom), CursorIcon::ResizeSouthWest),
        (ResizeDirection::SouthEast, corner(right, bottom), CursorIcon::ResizeSouthEast),
        (ResizeDirection::North, Rect::from_x_y_ranges(left..=right, top..=top + EDGE), CursorIcon::ResizeNorth),
        (ResizeDirection::South, Rect::from_x_y_ranges(left..=right, bottom - EDGE..=bottom), CursorIcon::ResizeSouth),
        (ResizeDirection::West, Rect::from_x_y_ranges(left..=left + EDGE, top..=bottom), CursorIcon::ResizeWest),
        (ResizeDirection::East, Rect::from_x_y_ranges(right - EDGE..=right, top..=bottom), CursorIcon::ResizeEast),
    ]
}
