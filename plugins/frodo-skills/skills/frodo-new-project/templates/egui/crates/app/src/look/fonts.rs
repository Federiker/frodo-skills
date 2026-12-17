use std::sync::Arc;

use egui::{FontData, FontDefinitions, FontFamily};

const NOW_REGULAR: &[u8] = include_bytes!("../../assets/fonts/now/Now-Regular.ttf");
const NOW_MEDIUM: &[u8] = include_bytes!("../../assets/fonts/now/Now-Medium.ttf");

/// The family for headings and the app's name: Now Medium.
#[must_use]
pub fn medium() -> FontFamily {
    FontFamily::Name("medium".into())
}

/// The fonts the interface draws with: Now (bundled, OFL), for every text, and Phosphor's icons after it, so an
/// icon can sit in any text. egui's own fonts are left out.
#[must_use]
pub fn definitions() -> FontDefinitions {
    let mut fonts = FontDefinitions::empty();
    fonts.font_data.insert("now".into(), Arc::new(FontData::from_static(NOW_REGULAR)));
    fonts.font_data.insert("now-medium".into(), Arc::new(FontData::from_static(NOW_MEDIUM)));
    fonts.families.insert(FontFamily::Proportional, vec!["now".into()]);
    fonts.families.insert(FontFamily::Monospace, vec!["now".into()]);
    fonts.families.insert(medium(), vec!["now-medium".into()]);
    egui_phosphor::add_to_fonts(&mut fonts, egui_phosphor::Variant::Regular);
    // Icons in headings too.
    if let Some(family) = fonts.families.get_mut(&medium()) {
        family.push("phosphor".into());
    }
    if let Some(family) = fonts.families.get_mut(&FontFamily::Monospace) {
        family.push("phosphor".into());
    }
    fonts
}
