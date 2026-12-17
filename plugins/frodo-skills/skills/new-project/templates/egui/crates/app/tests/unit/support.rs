use std::collections::HashMap;

use egui::ViewportCommand;
use egui_kittest::Harness;

use crate::App;

/// eframe's storage, in memory.
#[derive(Default)]
pub struct MemoryStorage(pub HashMap<String, String>);

impl eframe::Storage for MemoryStorage {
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

/// The whole app, made as eframe makes it, in a window-sized harness with no settings kept.
pub fn harness() -> Harness<'static, App> {
    harness_with(None)
}

/// The whole app, made as eframe makes it, with the settings a storage keeps.
pub fn harness_with(storage: Option<&MemoryStorage>) -> Harness<'static, App> {
    let mut harness = Harness::builder().with_size([1000.0, 700.0]).build_eframe(|cc| {
        App::new(&cc.egui_ctx, storage.map(|storage| storage as &dyn eframe::Storage))
    });
    harness.run();
    harness
}

/// The commands the last frame sent to the window.
pub fn window_commands(harness: &Harness<'_, App>) -> Vec<ViewportCommand> {
    harness.output().viewport_output.values().flat_map(|output| output.commands.iter().cloned()).collect()
}

/// How long a test waits for work on a thread (a second start heard, a file read) before giving up: long, so that a
/// busy computer (the whole suite at once, under coverage) never fails a test that is only slow.
pub const WAIT_LIMIT: std::time::Duration = std::time::Duration::from_mins(1);

/// Runs frames until `condition` holds, by the clock (not a count of frames: under load a frame can take a long
/// while), and fails, naming `what`, after [`WAIT_LIMIT`]. Click what may have moved meanwhile by its node
/// (`click_accesskit`), not by its place (`click`): a click by place lands on whatever is there by then.
pub fn wait_until(harness: &mut Harness<'_, App>, what: &str, condition: impl Fn(&Harness<'_, App>) -> bool) {
    let deadline = std::time::Instant::now() + WAIT_LIMIT;
    while !condition(harness) {
        assert!(std::time::Instant::now() < deadline, "waited {} seconds for {what}", WAIT_LIMIT.as_secs());
        harness.step();
        std::thread::sleep(std::time::Duration::from_millis(10));
    }
    harness.run();
}
