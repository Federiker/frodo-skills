use super::support::MemoryStorage;
use crate::{DEFAULT_TEXT_SCALE, Settings, TEXT_SCALES, TextStep, Theme, is_last_step, step_text_scale};

#[test]
fn the_theme_goes_round_windows_own_light_and_dark() {
    assert_eq!(Theme::System.next(), Theme::Light);
    assert_eq!(Theme::Light.next(), Theme::Dark);
    assert_eq!(Theme::Dark.next(), Theme::System);
    assert_eq!(Theme::System.name(), "Windows' own");
}

#[test]
fn the_text_steps_through_the_sizes_offered() {
    assert_eq!(step_text_scale(100, TextStep::Larger), 110);
    assert_eq!(step_text_scale(100, TextStep::Smaller), 90);
    assert_eq!(step_text_scale(140, TextStep::Reset), DEFAULT_TEXT_SCALE);
    // Between two sizes (kept by another version), a step goes to the nearest on its way.
    assert_eq!(step_text_scale(105, TextStep::Larger), 110);
    assert_eq!(step_text_scale(105, TextStep::Smaller), 100);
}

#[test]
fn the_largest_and_smallest_sizes_are_the_last_steps() {
    let (smallest, largest) = (TEXT_SCALES[0], TEXT_SCALES[TEXT_SCALES.len() - 1]);
    assert!(is_last_step(largest, TextStep::Larger));
    assert!(is_last_step(smallest, TextStep::Smaller));
    assert!(is_last_step(DEFAULT_TEXT_SCALE, TextStep::Reset));
    assert!(!is_last_step(DEFAULT_TEXT_SCALE, TextStep::Larger));
    assert_eq!(step_text_scale(largest, TextStep::Larger), largest);
}

#[test]
fn the_text_factor_stays_within_the_sizes_offered() {
    let at = |text_scale| Settings { text_scale, ..Settings::default() }.text_factor();
    assert!((at(125) - 1.25).abs() < f32::EPSILON);
    assert!((at(10) - 0.9).abs() < f32::EPSILON);
    assert!((at(900) - 1.6).abs() < f32::EPSILON);
}

#[test]
fn settings_missing_from_what_was_kept_take_the_usual_values() {
    // eframe keeps them as RON; an older version may have kept fewer of them.
    let mut storage = MemoryStorage::default();
    storage.0.insert(Settings::KEY.to_owned(), "(theme: Dark)".to_owned());
    let kept: Settings = eframe::get_value(&storage, Settings::KEY).unwrap();
    assert_eq!(kept, Settings { theme: Theme::Dark, text_scale: DEFAULT_TEXT_SCALE });
}

#[test]
fn settings_are_kept_and_read_back() {
    let mut storage = MemoryStorage::default();
    let settings = Settings { theme: Theme::Light, text_scale: 125 };
    eframe::set_value(&mut storage, Settings::KEY, &settings);
    assert_eq!(eframe::get_value::<Settings>(&storage, Settings::KEY), Some(settings));
}
