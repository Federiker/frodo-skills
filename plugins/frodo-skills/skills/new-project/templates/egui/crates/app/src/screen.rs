use std::path::PathBuf;

use egui::{Frame, Label, RichText, TextEdit, Ui};

use crate::look::{palette::Palette, style};

/// The screen under the title bar: the scaffold's sample, a card that greets a name with the core crate. Replace it
/// with the app's own first screen.
#[derive(Debug, Default)]
pub struct Screen {
    name: String,
    opened: Option<PathBuf>,
}

impl Screen {
    /// A file the app was started with, or a second start handed over: the sample only names it.
    pub fn open(&mut self, file: PathBuf) {
        self.opened = Some(file);
    }

    pub fn show(&mut self, ui: &mut Ui) {
        let palette = Palette::current(ui.ctx());
        ui.vertical_centered(|ui| {
            ui.add_space((ui.available_height() * 0.18).max(16.0));
            Frame::new()
                .fill(palette.surface)
                .stroke(egui::Stroke::new(1.0, palette.line))
                .corner_radius(egui::CornerRadius::same(style::RADIUS + 4))
                .inner_margin(style::card_margin(ui))
                .shadow(ui.visuals().popup_shadow)
                .show(ui, |ui| {
                    ui.set_width(ui.available_width().min(420.0));
                    ui.heading("%%title%%");
                    ui.add(Label::new(RichText::new("%%description%%").color(palette.muted)).wrap());
                    ui.add_space(12.0);
                    let label = ui.label("Your name");
                    ui.add(TextEdit::singleline(&mut self.name).hint_text("Ada").desired_width(f32::INFINITY))
                        .labelled_by(label.id);
                    ui.add_space(6.0);
                    match %%snake%%_core::greeting(&self.name) {
                        Ok(greeting) => ui.label(RichText::new(greeting).color(palette.accent).strong()),
                        Err(problem) => ui.label(RichText::new(problem.to_string()).color(palette.muted)),
                    };
                    if let Some(file) = &self.opened {
                        ui.add_space(6.0);
                        ui.label(RichText::new(format!("Opened {}", file.display())).color(palette.muted));
                    }
                });
        });
    }
}
