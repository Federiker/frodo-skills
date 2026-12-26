// The system's clipboard, for what other programs put there and what the app does: text and HTML. What the user had on
// it (its text, its HTML or its picture) is put back when the test ends, however it ends.
use arboard::{Clipboard as System, Error, ImageData};

use crate::outcome::Outcome;

/// What was on the clipboard before the test.
struct Before {
    text: Option<String>,
    html: Option<String>,
    picture: Option<ImageData<'static>>,
}

/// The clipboard, while a test uses it.
pub struct Clipboard {
    system: System,
    before: Before,
}

/// What is there in one form, or none when it is not there in it.
fn there<T>(found: Result<T, Error>) -> Outcome<Option<T>> {
    match found {
        Ok(found) => Ok(Some(found)),
        Err(Error::ContentNotAvailable) => Ok(None),
        Err(error) => Err(error.into()),
    }
}

impl Clipboard {
    /// The HTML there; none when there is none, which arboard says as an unknown error.
    fn html_of(system: &mut System) -> Option<String> {
        system.get().html().ok()
    }

    /// The clipboard, its contents kept to be put back.
    pub fn new() -> Outcome<Self> {
        let mut system = System::new()?;
        let before = Before {
            text: there(system.get_text())?,
            html: Self::html_of(&mut system),
            picture: there(system.get_image())?,
        };
        Ok(Self { system, before })
    }

    /// Puts `text` there alone, as a plain text editor does.
    pub fn put_text(&mut self, text: &str) -> Outcome {
        Ok(self.system.set_text(text)?)
    }

    /// Puts `html` there with `text` beside it, as a word processor or a browser does.
    pub fn put_html(&mut self, html: &str, text: &str) -> Outcome {
        Ok(self.system.set_html(html, Some(text))?)
    }

    /// The text there.
    pub fn text(&mut self) -> Outcome<Option<String>> {
        there(self.system.get_text())
    }

    /// The HTML there.
    pub fn html(&mut self) -> Option<String> {
        Self::html_of(&mut self.system)
    }

    /// Empties it, so what comes next is what the app put there.
    pub fn clear(&mut self) -> Outcome {
        Ok(self.system.clear()?)
    }
}

impl Drop for Clipboard {
    fn drop(&mut self) {
        let back = match (self.before.html.take(), self.before.picture.take()) {
            (Some(html), _) => self.system.set_html(html, self.before.text.take()),
            (None, Some(picture)) => self.system.set_image(picture),
            (None, None) => match self.before.text.take() {
                Some(text) => self.system.set_text(text),
                None => self.system.clear(),
            },
        };
        if let Err(error) = back {
            eprintln!("What was on the clipboard could not be put back: {error}");
        }
    }
}
