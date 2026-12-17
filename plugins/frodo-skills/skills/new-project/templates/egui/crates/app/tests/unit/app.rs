use eframe::App as _;
use egui::{Key, Modifiers, ViewportCommand};
use egui_kittest::kittest::Queryable;

use super::support::{MemoryStorage, harness, harness_with, window_commands};
use crate::{Settings, TextStep, Theme};

#[test]
fn shows_the_title_bar_and_the_sample_screen() {
    let harness = harness();
    // In the title bar, and as the sample's heading.
    assert!(harness.get_all_by_label("%%title%%").count() >= 1);
    harness.get_by_label("Theme: Windows' own");
    harness.get_by_label("Text size: 100%");
    harness.get_by_label("Close");
}

#[test]
fn the_sample_screen_greets_a_name() {
    let mut harness = harness();
    harness.get_by_label("Your name").focus();
    harness.run();
    harness.get_by_label("Your name").type_text("Ada");
    harness.run();
    harness.get_by_label("Hello, Ada!");
}

#[test]
fn the_theme_button_goes_round_the_themes() {
    let mut harness = harness();
    harness.get_by_label("Theme: Windows' own").click();
    harness.run();
    assert_eq!(harness.state().settings().theme, Theme::Light);
    assert_eq!(harness.ctx.theme(), egui::Theme::Light);
    harness.get_by_label("Theme: Light").click();
    harness.run();
    assert_eq!(harness.ctx.theme(), egui::Theme::Dark);
    harness.get_by_label("Theme: Dark").click();
    harness.run();
    assert_eq!(harness.state().settings().theme, Theme::System);
}

#[test]
fn the_text_size_opens_its_steps() {
    let mut harness = harness();
    harness.get_by_label("Text size: 100%").click();
    harness.run();
    harness.get_by_label("A+").click();
    harness.run();
    assert_eq!(harness.state().settings().text_scale, 110);
    harness.get_by_label("A−").click();
    harness.run();
    harness.get_by_label("A−").click();
    harness.run();
    assert_eq!(harness.state().settings().text_scale, 90);
    harness.get_by_label("Reset").click();
    harness.run();
    assert_eq!(harness.state().settings().text_scale, 100);
}

#[test]
fn ctrl_and_plus_minus_or_zero_change_the_text_size() {
    let mut harness = harness();
    harness.key_press_modifiers(Modifiers::COMMAND, Key::Plus);
    harness.run();
    assert_eq!(harness.state().settings().text_scale, 110);
    harness.key_press_modifiers(Modifiers::COMMAND, Key::Minus);
    harness.key_press_modifiers(Modifiers::COMMAND, Key::Minus);
    harness.run();
    assert_eq!(harness.state().settings().text_scale, 90);
    harness.key_press_modifiers(Modifiers::COMMAND, Key::Num0);
    harness.run();
    assert_eq!(harness.state().settings().text_scale, 100);
}

#[test]
fn the_window_buttons_ask_the_window() {
    let mut harness = harness();
    harness.get_by_label("Close").click();
    harness.step();
    assert!(window_commands(&harness).contains(&ViewportCommand::Close));
    harness.get_by_label("%%maximizeWord%%").click();
    harness.step();
    assert!(window_commands(&harness).contains(&ViewportCommand::Maximized(true)));
    harness.get_by_label("%%minimizeWord%%").click();
    harness.step();
    assert!(window_commands(&harness).contains(&ViewportCommand::Minimized(true)));
}

#[test]
fn settings_are_read_at_start_and_kept_at_the_end() {
    let mut storage = MemoryStorage::default();
    eframe::set_value(&mut storage, Settings::KEY, &Settings { theme: Theme::Dark, text_scale: 125 });
    let mut harness = harness_with(Some(&storage));
    harness.get_by_label("Theme: Dark");
    harness.get_by_label("Text size: 125%");
    harness.state_mut().step_text(&egui::Context::default(), TextStep::Larger);

    let mut kept = MemoryStorage::default();
    harness.state_mut().save(&mut kept);
    assert_eq!(eframe::get_value::<Settings>(&kept, Settings::KEY).unwrap().text_scale, 140);
}
