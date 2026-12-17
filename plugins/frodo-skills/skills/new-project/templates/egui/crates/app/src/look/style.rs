use egui::{
    Color32, CornerRadius, FontFamily, FontId, Margin, Shadow, Stroke, Style, TextStyle, ThemePreference, Vec2,
    Visuals,
};

use crate::{
    look::{fonts, palette::Palette},
    settings::{Settings, Theme},
};

/// The corners' radius of buttons, fields and cards.
pub const RADIUS: u8 = 8;

/// Shows the settings: the fonts, the theme (Windows' own follows Windows as it changes) and the text's size.
/// Called at start and whenever the settings change.
pub fn apply(ctx: &egui::Context, settings: &Settings) {
    ctx.set_fonts(fonts::definitions());
    ctx.set_theme(match settings.theme {
        Theme::System => ThemePreference::System,
        Theme::Light => ThemePreference::Light,
        Theme::Dark => ThemePreference::Dark,
    });
    ctx.set_visuals_of(egui::Theme::Light, visuals(&Palette::LIGHT, false));
    ctx.set_visuals_of(egui::Theme::Dark, visuals(&Palette::DARK, true));
    let factor = settings.text_factor();
    ctx.all_styles_mut(|style| set_text_sizes(style, factor));
    // The text size has its own keys (Ctrl and +, - or 0); egui's zoom would scale everything instead.
    ctx.options_mut(|options| options.zoom_with_keyboard = false);
}

/// The text styles at a size factor (1.0 is the usual size), and the room around buttons in step with them.
pub fn set_text_sizes(style: &mut Style, factor: f32) {
    let size = |points: f32| points * factor;
    style.text_styles = [
        (TextStyle::Small, FontId::new(size(12.0), FontFamily::Proportional)),
        (TextStyle::Body, FontId::new(size(14.5), FontFamily::Proportional)),
        (TextStyle::Button, FontId::new(size(14.5), FontFamily::Proportional)),
        (TextStyle::Monospace, FontId::new(size(13.5), FontFamily::Monospace)),
        (TextStyle::Heading, FontId::new(size(24.0), fonts::medium())),
    ]
    .into();
    style.spacing.button_padding = Vec2::new(size(12.0), size(6.0));
    style.spacing.item_spacing = Vec2::new(8.0, size(8.0));
    style.spacing.interact_size.y = size(30.0);
}

/// egui's visuals in a palette's shades.
#[must_use]
pub fn visuals(palette: &Palette, dark: bool) -> Visuals {
    let mut visuals = if dark { Visuals::dark() } else { Visuals::light() };
    let radius = CornerRadius::same(RADIUS);
    visuals.override_text_color = None;
    visuals.panel_fill = palette.background;
    visuals.window_fill = palette.panel;
    visuals.window_stroke = Stroke::new(1.0, palette.line_strong);
    visuals.window_corner_radius = CornerRadius::same(RADIUS + 4);
    visuals.menu_corner_radius = CornerRadius::same(RADIUS + 2);
    visuals.window_shadow = shadow(dark, 24, 40);
    visuals.popup_shadow = shadow(dark, 12, 28);
    visuals.faint_bg_color = palette.hover;
    visuals.extreme_bg_color = palette.surface;
    visuals.text_edit_bg_color = Some(palette.surface);
    visuals.hyperlink_color = palette.accent;
    visuals.error_fg_color = palette.problem;
    visuals.warn_fg_color = palette.problem;
    visuals.selection.bg_fill = palette.accent.gamma_multiply(0.35);
    visuals.selection.stroke = Stroke::new(1.0, palette.ink);
    visuals.text_cursor.stroke = Stroke::new(2.0, palette.accent);

    let widgets = &mut visuals.widgets;
    widgets.noninteractive.bg_fill = palette.panel;
    widgets.noninteractive.weak_bg_fill = palette.panel;
    widgets.noninteractive.bg_stroke = Stroke::new(1.0, palette.line);
    widgets.noninteractive.fg_stroke = Stroke::new(1.0, palette.ink);
    widgets.noninteractive.corner_radius = radius;
    for (state, fill, line) in [
        (&mut widgets.inactive, palette.surface, palette.line_strong),
        (&mut widgets.hovered, palette.hover, palette.accent),
        (&mut widgets.active, palette.hover, palette.accent_strong),
        (&mut widgets.open, palette.hover, palette.line_strong),
    ] {
        state.bg_fill = fill;
        state.weak_bg_fill = fill;
        state.bg_stroke = Stroke::new(1.0, line);
        state.fg_stroke = Stroke::new(1.5, palette.ink);
        state.corner_radius = radius;
        state.expansion = 0.0;
    }
    visuals
}

fn shadow(dark: bool, offset: i8, blur: u8) -> Shadow {
    let alpha = if dark { 110 } else { 40 };
    Shadow { offset: [0, offset / 2], blur, spread: 0, color: Color32::from_black_alpha(alpha) }
}

/// The room inside a card: as large as its text grows.
#[must_use]
pub fn card_margin(ui: &egui::Ui) -> Margin {
    let body = ui.text_style_height(&TextStyle::Body);
    #[expect(clippy::cast_possible_truncation, reason = "a small number of points")]
    let room = (body * 1.4).round() as i8;
    Margin::same(room)
}
