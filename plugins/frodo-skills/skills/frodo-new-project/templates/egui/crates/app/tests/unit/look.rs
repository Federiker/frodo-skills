use egui::{FontFamily, TextStyle};

use crate::look::{fonts, palette::Palette, style};

#[test]
fn the_fonts_are_now_with_phosphor_icons_after_it() {
    let fonts = fonts::definitions();
    let proportional = &fonts.families[&FontFamily::Proportional];
    assert_eq!(proportional[0], "now");
    assert!(proportional.contains(&"phosphor".to_owned()));
    assert_eq!(fonts.families[&fonts::medium()][0], "now-medium");
}

#[test]
fn the_text_styles_follow_the_size_factor() {
    let mut usual = egui::Style::default();
    style::set_text_sizes(&mut usual, 1.0);
    let mut larger = egui::Style::default();
    style::set_text_sizes(&mut larger, 1.4);
    let body = |style: &egui::Style| style.text_styles[&TextStyle::Body].size;
    assert!((body(&larger) / body(&usual) - 1.4).abs() < 1e-4);
    assert_eq!(usual.text_styles[&TextStyle::Heading].family, fonts::medium());
}

#[test]
fn each_theme_draws_with_its_palette() {
    let light = style::visuals(&Palette::LIGHT, false);
    let dark = style::visuals(&Palette::DARK, true);
    assert!(!light.dark_mode);
    assert!(dark.dark_mode);
    assert_eq!(light.panel_fill, Palette::LIGHT.background);
    assert_eq!(dark.panel_fill, Palette::DARK.background);
    assert_eq!(Palette::of(egui::Theme::Dark), Palette::DARK);
}
