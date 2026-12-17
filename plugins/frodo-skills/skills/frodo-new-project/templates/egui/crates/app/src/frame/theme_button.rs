use egui::Ui;
use egui_phosphor::regular::{MONITOR, MOON, SUN};

use crate::{settings::Theme, widgets::icon_button};

/// The theme: each press goes to the next of Windows' own, light and dark. Gives back the theme chosen, if any.
pub fn theme_button(ui: &mut Ui, theme: Theme) -> Option<Theme> {
    let icon = match theme {
        Theme::System => MONITOR,
        Theme::Light => SUN,
        Theme::Dark => MOON,
    };
    let words = format!("Theme: {}", theme.name());
    icon_button(ui, icon, &words).clicked().then(|| theme.next())
}
