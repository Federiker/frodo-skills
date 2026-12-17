use egui::Color32;

/// Every shade the interface draws with, for one theme. The accent is the green of assets/icon.svg.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Palette {
    /// Behind everything: the window and the screen under the title bar.
    pub background: Color32,
    /// The title bar, side panels and popups.
    pub panel: Color32,
    /// Cards and fields.
    pub surface: Color32,
    pub ink: Color32,
    pub muted: Color32,
    pub line: Color32,
    pub line_strong: Color32,
    pub accent: Color32,
    pub accent_strong: Color32,
    /// Text on the accent.
    pub accent_ink: Color32,
    pub hover: Color32,
    pub problem: Color32,
}

impl Palette {
    pub const LIGHT: Self = Self {
        background: Color32::from_rgb(0xf6, 0xf5, 0xf1),
        panel: Color32::from_rgb(0xff, 0xff, 0xff),
        surface: Color32::from_rgb(0xff, 0xff, 0xff),
        ink: Color32::from_rgb(0x1d, 0x23, 0x20),
        muted: Color32::from_rgb(0x59, 0x62, 0x5d),
        line: Color32::from_rgb(0xd9, 0xdc, 0xd5),
        line_strong: Color32::from_rgb(0xb5, 0xbc, 0xb3),
        accent: Color32::from_rgb(0x3d, 0x6b, 0x5a),
        accent_strong: Color32::from_rgb(0x2f, 0x56, 0x47),
        accent_ink: Color32::from_rgb(0xff, 0xff, 0xff),
        hover: Color32::from_rgb(0xee, 0xf1, 0xec),
        problem: Color32::from_rgb(0xb3, 0x26, 0x1e),
    };

    pub const DARK: Self = Self {
        background: Color32::from_rgb(0x16, 0x1a, 0x18),
        panel: Color32::from_rgb(0x1d, 0x23, 0x20),
        surface: Color32::from_rgb(0x23, 0x2a, 0x27),
        ink: Color32::from_rgb(0xe4, 0xeb, 0xe7),
        muted: Color32::from_rgb(0x9e, 0xab, 0xa4),
        line: Color32::from_rgb(0x31, 0x3b, 0x36),
        line_strong: Color32::from_rgb(0x4b, 0x5a, 0x53),
        accent: Color32::from_rgb(0x8f, 0xcf, 0xb4),
        accent_strong: Color32::from_rgb(0xb0, 0xdf, 0xca),
        accent_ink: Color32::from_rgb(0x11, 0x27, 0x1e),
        hover: Color32::from_rgb(0x27, 0x30, 0x2c),
        problem: Color32::from_rgb(0xf2, 0x90, 0x8a),
    };

    /// The palette of a theme as it shows now (light or dark).
    #[must_use]
    pub fn of(theme: egui::Theme) -> Self {
        match theme {
            egui::Theme::Light => Self::LIGHT,
            egui::Theme::Dark => Self::DARK,
        }
    }

    /// The palette the interface shows now.
    #[must_use]
    pub fn current(ctx: &egui::Context) -> Self {
        Self::of(ctx.theme())
    }
}
