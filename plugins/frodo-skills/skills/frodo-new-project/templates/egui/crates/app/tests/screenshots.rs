//! Pictures of the interface for the docs (`mise run screenshots`): the app drawn with no window, by the graphics
//! card or Windows' software renderer, into docs/screenshots/. Not part of the tests (`#[ignore]`): run it after a
//! visible change and look at the pictures before committing them.

use std::{collections::HashMap, path::PathBuf};

use egui_kittest::Harness;
use %%snake%%_app::{App, Settings, Theme};

#[test]
#[ignore = "writes docs/screenshots; run with `mise run screenshots`"]
fn screenshots() {
    picture("main-light", Theme::Light).unwrap();
    picture("main-dark", Theme::Dark).unwrap();
}

/// Draws the app in a theme, as a 1120 by 760 window at 150%, into docs/screenshots/<name>.png.
fn picture(name: &str, theme: Theme) -> Result<(), String> {
    let mut storage = Memory::default();
    eframe::set_value(&mut storage, Settings::KEY, &Settings { theme, ..Settings::default() });
    // The harness puts its own theme on after the app's; eframe does not.
    let shown = if theme == Theme::Dark { egui::Theme::Dark } else { egui::Theme::Light };
    let mut harness = Harness::builder()
        .with_size([1120.0, 760.0])
        .with_pixels_per_point(1.5)
        .with_theme(shown)
        .with_render_cursor(false)
        .build_eframe(|cc| App::new(&cc.egui_ctx, Some(&storage)));
    harness.run();
    save(&mut harness, name)
}

fn save(harness: &mut Harness<'_, App>, name: &str) -> Result<(), String> {
    let folder = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../docs/screenshots");
    std::fs::create_dir_all(&folder).map_err(|error| error.to_string())?;
    let image = harness.render()?;
    image.save(folder.join(format!("{name}.png"))).map_err(|error| error.to_string())
}

/// eframe's storage, in memory.
#[derive(Default)]
struct Memory(HashMap<String, String>);

impl eframe::Storage for Memory {
    fn get_string(&self, key: &str) -> Option<String> {
        self.0.get(key).cloned()
    }

    fn set_string(&mut self, key: &str, value: String) {
        self.0.insert(key.to_owned(), value);
    }

    fn remove_string(&mut self, key: &str) {
        self.0.remove(key);
    }

    fn flush(&mut self) {}
}
