mod app;
pub mod diagnostics;
pub mod frame;
pub mod look;
mod run;
mod screen;
mod settings;
pub mod widgets;

pub use app::App;
pub use run::{APP_ID, Start, TITLE, VERSION, file_from_arguments, local_data_folder, native_options, run, start};
pub use settings::{DEFAULT_TEXT_SCALE, Settings, TEXT_SCALES, TextStep, Theme, is_last_step, step_text_scale};

#[cfg(test)]
#[path = "../tests/unit/tests.rs"]
mod tests;
