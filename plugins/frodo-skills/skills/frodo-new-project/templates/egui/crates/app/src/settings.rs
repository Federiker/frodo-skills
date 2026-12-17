use serde::{Deserialize, Serialize};

/// The text sizes offered, in percent of the usual one.
pub const TEXT_SCALES: [u16; 6] = [90, 100, 110, 125, 140, 160];

/// The usual text size, in percent.
pub const DEFAULT_TEXT_SCALE: u16 = 100;

/// The interface's theme: Windows' own, light or dark.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
pub enum Theme {
    #[default]
    System,
    Light,
    Dark,
}

impl Theme {
    /// The theme after this one, as the theme button goes round: Windows' own, light, dark.
    #[must_use]
    pub fn next(self) -> Self {
        match self {
            Self::System => Self::Light,
            Self::Light => Self::Dark,
            Self::Dark => Self::System,
        }
    }

    /// Its name in the interface.
    #[must_use]
    pub fn name(self) -> &'static str {
        match self {
            Self::System => "Windows' own",
            Self::Light => "Light",
            Self::Dark => "Dark",
        }
    }
}

/// A change of the text's size: a step larger or smaller, or back to the usual one.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TextStep {
    Larger,
    Smaller,
    Reset,
}

/// The size after a step: the next of the sizes offered, larger or smaller; the largest and the smallest stay as
/// they are. A size between those offered (kept by another version) steps to the nearest one on its way.
#[must_use]
pub fn step_text_scale(scale: u16, step: TextStep) -> u16 {
    match step {
        TextStep::Reset => DEFAULT_TEXT_SCALE,
        TextStep::Larger => TEXT_SCALES.into_iter().find(|&size| size > scale).unwrap_or(scale),
        TextStep::Smaller => TEXT_SCALES.into_iter().rev().find(|&size| size < scale).unwrap_or(scale),
    }
}

/// Whether a step would change nothing: at the largest or the smallest size, or at the usual one for reset.
#[must_use]
pub fn is_last_step(scale: u16, step: TextStep) -> bool {
    step_text_scale(scale, step) == scale
}

/// What the app keeps between runs (eframe's storage, in the app's data folder).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default)]
pub struct Settings {
    pub theme: Theme,
    /// The text's size, in percent of the usual one.
    pub text_scale: u16,
}

impl Default for Settings {
    fn default() -> Self {
        Self { theme: Theme::System, text_scale: DEFAULT_TEXT_SCALE }
    }
}

impl Settings {
    /// The key the settings are kept under.
    pub const KEY: &'static str = "settings";

    /// The text's size as a factor (1.0 is the usual size), kept within the sizes offered.
    #[must_use]
    pub fn text_factor(&self) -> f32 {
        let lowest = TEXT_SCALES[0];
        let highest = TEXT_SCALES[TEXT_SCALES.len() - 1];
        f32::from(self.text_scale.clamp(lowest, highest)) / 100.0
    }
}
