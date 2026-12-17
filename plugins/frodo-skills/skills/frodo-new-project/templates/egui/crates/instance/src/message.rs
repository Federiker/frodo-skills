// What a second start says to the first: one JSON line, versioned, so that %%title%% versions do not confuse each other.
use std::path::{Path, PathBuf};

use serde::{Deserialize, Serialize};

use crate::{Error, Handed};

/// The message format's version.
pub const VERSION: u32 = 1;

/// The longest message read, in bytes: a path and a little more. A longer one is not %%title%%'s.
pub const LIMIT: u64 = 64 * 1024;

#[derive(Debug, Deserialize, Serialize)]
struct Wire {
    version: u32,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    file: Option<String>,
}

/// The line a second start sends, `{"version":1,"file":"…"}` and a newline; no `file` when it has none.
pub fn line(file: Option<&Path>) -> Result<String, Error> {
    let file = file
        .map(|path| path.to_str().map(str::to_owned).ok_or(Error::NotUnicode))
        .transpose()?;
    let wire = Wire { version: VERSION, file };
    #[expect(clippy::expect_used, reason = "a version and a string always serialise")]
    let mut text = serde_json::to_string(&wire).expect("a message serialises");
    text.push('\n');
    Ok(text)
}

/// What a line says: the file it hands over, `Some` with no file for a start with no file or from a %%title%% whose messages are
/// of another version (which %%title%% cannot read, though its window still comes to the front), and `None` for a line
/// that is no message of %%title%%'s.
pub fn parse(line: &str) -> Option<Handed> {
    let wire: Wire = serde_json::from_str(line.trim_end()).ok()?;
    if wire.version != VERSION {
        return Some(Handed { file: None });
    }
    Some(Handed {
        file: wire.file.filter(|file| !file.is_empty()).map(PathBuf::from),
    })
}
