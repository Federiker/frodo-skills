use std::path::{Path, PathBuf};

use crate::{
    Error, Handed, VERSION,
    message::{line, parse},
};

#[test]
fn a_message_is_one_json_line_with_its_version() {
    let text = line(Some(Path::new("C:\\Books\\Keeper.txt"))).unwrap();
    assert_eq!(text, "{\"version\":1,\"file\":\"C:\\\\Books\\\\Keeper.txt\"}\n");
    assert_eq!(VERSION, 1);
}

#[test]
fn a_start_with_no_file_leaves_the_file_out() {
    assert_eq!(line(None).unwrap(), "{\"version\":1}\n");
}

#[test]
fn what_is_written_is_read_back() {
    let path = PathBuf::from("/home/ann/Keeper.txt");
    let text = line(Some(&path)).unwrap();
    assert_eq!(parse(&text), Some(Handed { file: Some(path) }));
    assert_eq!(parse(&line(None).unwrap()), Some(Handed { file: None }));
}

#[test]
fn a_message_of_another_version_is_a_start_with_no_file() {
    assert_eq!(
        parse("{\"version\":2,\"file\":\"x.txt\"}\n"),
        Some(Handed { file: None })
    );
}

#[test]
fn an_empty_file_is_no_file() {
    assert_eq!(parse("{\"version\":1,\"file\":\"\"}"), Some(Handed { file: None }));
}

#[test]
fn what_is_no_message_is_not_read() {
    for text in [
        "",
        "\n",
        "hello",
        "{\"file\":\"a\"}",
        "{\"version\":\"1\"}",
        "{\"version\":1,\"file\":3}",
    ] {
        assert_eq!(parse(text), None, "{text:?}");
    }
}

#[cfg(unix)]
#[test]
fn a_path_that_is_not_text_is_refused() {
    use std::{ffi::OsStr, os::unix::ffi::OsStrExt};
    let path = Path::new(OsStr::from_bytes(&[0x66, 0xff, 0x6f]));
    assert!(matches!(line(Some(path)), Err(Error::NotUnicode)));
}

#[test]
fn errors_say_what_went_wrong() {
    let io = || std::io::Error::other("no");
    for (error, words) in [
        (Error::Name(io()), "name"),
        (Error::Hand(io()), "handed"),
        (Error::NotUnicode, "not text"),
        (Error::Listen(io()), "listen"),
    ] {
        assert!(error.to_string().contains(words), "{error}");
    }
    assert!(std::error::Error::source(&Error::Hand(io())).is_some());
    assert!(std::error::Error::source(&Error::NotUnicode).is_none());
}
