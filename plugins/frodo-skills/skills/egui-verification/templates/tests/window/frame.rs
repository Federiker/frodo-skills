// The window's own frame: its buttons, its edges, its place at the next start. For an app that draws its own title bar;
// with the system's, keep the last two.
use uiautomation::types::{ControlType, Point, Rect, WindowVisualState};

use crate::{
    folder::Folder,
    outcome::Outcome,
    place::same,
    words::{CLOSE, MAXIMISE, MINIMISE, RESTORE},
};

#[test]
#[ignore = "drives the real window"]
fn the_title_bars_buttons_minimise_maximise_restore_and_close_the_window() -> Outcome {
    let folder = Folder::new()?;
    let mut app = folder.launch()?;
    assert_eq!(app.state()?, WindowVisualState::Normal);

    app.invoke(MAXIMISE)?;
    app.becomes(WindowVisualState::Maximized)?;
    app.invoke(RESTORE)?;
    app.becomes(WindowVisualState::Normal)?;

    app.invoke(MINIMISE)?;
    app.becomes(WindowVisualState::Minimized)?;
    // Back from the taskbar, as the system does it.
    app.set_state(WindowVisualState::Normal)?;
    app.becomes(WindowVisualState::Normal)?;
    app.close()
}

#[test]
#[ignore = "drives the real window"]
fn the_right_edge_dragged_widens_the_window() -> Outcome {
    let folder = Folder::new()?;
    let mut app = folder.launch()?;
    app.find(ControlType::Button, CLOSE)?;
    let start = app.put(160, 120, 1000, 700)?;
    let middle = start.get_top() + start.get_height() / 2;
    app.drag(
        Point::new(start.get_right() - 2, middle),
        Point::new(start.get_right() + 78, middle),
    )?;
    same(
        app.rect()?,
        Rect::new(
            start.get_left(),
            start.get_top(),
            start.get_right() + 80,
            start.get_bottom(),
        ),
    )?;
    app.close()
}

#[test]
#[ignore = "drives the real window"]
fn windows_up_and_down_and_alt_f4_work() -> Outcome {
    let folder = Folder::new()?;
    let mut app = folder.launch()?;
    app.find(ControlType::Button, CLOSE)?;
    app.keys("{win}{up}")?;
    app.becomes(WindowVisualState::Maximized)?;
    app.keys("{win}{down}")?;
    app.becomes(WindowVisualState::Normal)?;
    app.keys("{alt}{F4}")?;
    let ended = app.ended()?;
    assert!(ended.success(), "the app ended with {ended}");
    Ok(())
}

#[test]
#[ignore = "drives the real window"]
fn the_windows_place_and_size_are_there_at_the_next_start() -> Outcome {
    let folder = Folder::new()?;
    let mut app = folder.launch()?;
    app.find(ControlType::Button, CLOSE)?;
    let place = app.put(140, 90, 1040, 700)?;
    app.close()?;
    drop(app);

    let mut app = folder.launch()?;
    app.comes_to(place)?;
    app.close()
}
