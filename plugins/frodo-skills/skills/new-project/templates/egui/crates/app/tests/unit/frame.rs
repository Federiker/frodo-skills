use egui::{Rect, ResizeDirection, pos2};

use crate::{
    Settings,
    frame::{TITLE_BAR_HEIGHT, grips, title_bar_height},
};

#[test]
fn every_edge_and_corner_of_the_window_resizes_it() {
    let window = Rect::from_min_max(pos2(0.0, 0.0), pos2(800.0, 600.0));
    let found = grips(window);
    let at = |x: f32, y: f32| found.iter().find(|(_, rect, _)| rect.contains(pos2(x, y))).map(|(direction, ..)| *direction);
    assert_eq!(at(1.0, 1.0), Some(ResizeDirection::NorthWest));
    assert_eq!(at(799.0, 599.0), Some(ResizeDirection::SouthEast));
    assert_eq!(at(400.0, 1.0), Some(ResizeDirection::North));
    assert_eq!(at(1.0, 300.0), Some(ResizeDirection::West));
    assert_eq!(at(799.0, 300.0), Some(ResizeDirection::East));
    assert_eq!(at(400.0, 599.0), Some(ResizeDirection::South));
    assert_eq!(at(400.0, 300.0), None);
}

#[test]
fn the_title_bar_grows_with_the_text_only() {
    let at = |text_scale| title_bar_height(&Settings { text_scale, ..Settings::default() });
    assert!((at(100) - TITLE_BAR_HEIGHT).abs() < f32::EPSILON);
    assert!((at(90) - TITLE_BAR_HEIGHT).abs() < f32::EPSILON);
    assert!(at(160) > TITLE_BAR_HEIGHT);
}
