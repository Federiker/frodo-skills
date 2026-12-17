use std::path::PathBuf;

use %%snake%%_instance::Listening;
use egui::{CentralPanel, Frame, Panel, Ui, ViewportCommand};

use crate::{
    frame::{TitleBarChange, resize_grips, text_step_from_keys, title_bar, title_bar_height},
    look::{palette::Palette, style},
    run::TITLE,
    screen::Screen,
    settings::{Settings, TextStep, step_text_scale},
};

/// The app: its settings, its title bar and the screen under it, and the starts that follow this one.
pub struct App {
    settings: Settings,
    screen: Screen,
    second_starts: Option<Listening>,
}

impl App {
    /// The app with the settings kept from the last run (the usual ones if there are none), shown at once.
    #[must_use]
    pub fn new(ctx: &egui::Context, storage: Option<&dyn eframe::Storage>) -> Self {
        let settings = storage.and_then(|storage| eframe::get_value(storage, Settings::KEY)).unwrap_or_default();
        style::apply(ctx, &settings);
        Self { settings, screen: Screen::default(), second_starts: None }
    }

    /// Hears the starts that follow this one (one %%title%% at a time, `crates/instance`): for each, the window comes
    /// to the front, and the file it was given opens. None when the app could not tell whether it is alone.
    pub fn hear_second_starts(&mut self, listening: Option<Listening>) {
        self.second_starts = listening;
    }

    /// Opens a file the app was started with, or a second start handed over.
    pub fn open(&mut self, file: PathBuf) {
        self.screen.open(file);
    }

    /// The window comes to the front (shown again and not minimised; the system may decline it the focus) for each
    /// second start heard since the last frame, and their files open.
    fn hear(&mut self, ctx: &egui::Context) {
        let Some(listening) = &self.second_starts else { return };
        let handed = listening.take();
        if handed.is_empty() {
            return;
        }
        ctx.send_viewport_cmd(ViewportCommand::Visible(true));
        ctx.send_viewport_cmd(ViewportCommand::Minimized(false));
        ctx.send_viewport_cmd(ViewportCommand::Focus);
        for file in handed.into_iter().filter_map(|handed| handed.file) {
            self.open(file);
        }
    }

    #[must_use]
    pub fn settings(&self) -> &Settings {
        &self.settings
    }

    /// One frame of the whole window.
    pub fn show(&mut self, ui: &mut Ui) {
        self.hear(ui.ctx());
        if let Some(step) = text_step_from_keys(ui.ctx()) {
            self.change(ui.ctx(), TitleBarChange::TextStep(step));
        }
        let palette = Palette::current(ui.ctx());
        let bar = Panel::top("title-bar")
            .exact_size(title_bar_height(&self.settings))
            .resizable(false)
            .frame(Frame::NONE.fill(palette.panel))
            .show(ui, |ui| title_bar(ui, TITLE, &self.settings));
        CentralPanel::default().frame(Frame::NONE.fill(palette.background)).show(ui, |ui| self.screen.show(ui));
        resize_grips(ui);
        if let Some(change) = bar.inner {
            self.change(ui.ctx(), change);
        }
    }

    fn change(&mut self, ctx: &egui::Context, change: TitleBarChange) {
        match change {
            TitleBarChange::Theme(theme) => self.settings.theme = theme,
            TitleBarChange::TextStep(step) => {
                self.settings.text_scale = step_text_scale(self.settings.text_scale, step);
            }
        }
        style::apply(ctx, &self.settings);
    }

    /// Changes the text's size by a step, as Ctrl and +, - or 0 do.
    pub fn step_text(&mut self, ctx: &egui::Context, step: TextStep) {
        self.change(ctx, TitleBarChange::TextStep(step));
    }
}

impl eframe::App for App {
    fn ui(&mut self, ui: &mut Ui, _frame: &mut eframe::Frame) {
        self.show(ui);
    }

    fn save(&mut self, storage: &mut dyn eframe::Storage) {
        eframe::set_value(storage, Settings::KEY, &self.settings);
    }
}
