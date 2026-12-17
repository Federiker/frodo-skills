use std::{
    io::Write,
    path::{Path, PathBuf},
    sync::{
        Arc,
        atomic::{AtomicUsize, Ordering},
    },
};

use interprocess::local_socket::{Stream, prelude::*};

use super::{heard, unique};
use crate::{Claim, Handed, claim, socket::socket};

/// The first %%title%%'s listening, with a count of its wake-ups.
fn first(name: &str) -> (crate::Listening, Arc<AtomicUsize>) {
    let woken = Arc::new(AtomicUsize::new(0));
    let counted = Arc::clone(&woken);
    let Claim::First(listening) = claim(name, None, move || {
        counted.fetch_add(1, Ordering::SeqCst);
    })
    .unwrap() else {
        panic!("nothing was running, so this is the first");
    };
    (listening, woken)
}

fn second(name: &str, file: Option<&Path>) {
    assert!(matches!(claim(name, file, || {}).unwrap(), Claim::Handed));
}

#[test]
fn a_second_start_hands_its_file_to_the_first() {
    let name = unique();
    let (listening, woken) = first(&name);
    second(&name, Some(Path::new("Keeper.txt")));
    assert_eq!(
        heard(&listening, 1),
        [Handed {
            file: Some(PathBuf::from("Keeper.txt"))
        }]
    );
    assert_eq!(woken.load(Ordering::SeqCst), 1);
}

#[test]
fn a_second_start_with_no_file_still_wakes_the_first() {
    let name = unique();
    let (listening, woken) = first(&name);
    second(&name, None);
    assert_eq!(heard(&listening, 1), [Handed { file: None }]);
    assert_eq!(woken.load(Ordering::SeqCst), 1);
}

#[test]
fn several_starts_are_all_heard() {
    let name = unique();
    let (listening, _) = first(&name);
    for file in ["a.txt", "b.txt", "c.txt"] {
        second(&name, Some(Path::new(file)));
    }
    let mut files: Vec<_> = heard(&listening, 3)
        .into_iter()
        .filter_map(|handed| handed.file)
        .collect();
    files.sort();
    assert_eq!(files, ["a.txt", "b.txt", "c.txt"].map(PathBuf::from));
}

#[test]
fn a_connection_that_says_nothing_holds_up_no_one() {
    let name = unique();
    let (listening, _) = first(&name);
    let silent = Stream::connect(socket(&name).unwrap()).unwrap();
    second(&name, Some(Path::new("Keeper.txt")));
    assert_eq!(heard(&listening, 1).len(), 1);
    drop(silent);
}

#[test]
fn what_is_no_message_is_ignored() {
    let name = unique();
    let (listening, _) = first(&name);
    let mut stream = Stream::connect(socket(&name).unwrap()).unwrap();
    stream.write_all(b"not json at all\n").unwrap();
    drop(stream);
    // A line longer than the limit, with no end, is cut off and read as no message.
    let mut stream = Stream::connect(socket(&name).unwrap()).unwrap();
    stream.write_all(&vec![b'a'; 70_000]).ok();
    drop(stream);
    second(&name, Some(Path::new("after.txt")));
    assert_eq!(
        heard(&listening, 1),
        [Handed {
            file: Some(PathBuf::from("after.txt"))
        }]
    );
}

#[test]
fn a_message_of_another_version_is_heard_without_its_file() {
    let name = unique();
    let (listening, _) = first(&name);
    let mut stream = Stream::connect(socket(&name).unwrap()).unwrap();
    stream.write_all(b"{\"version\":99,\"file\":\"x.txt\"}\n").unwrap();
    drop(stream);
    assert_eq!(heard(&listening, 1), [Handed { file: None }]);
}

#[test]
fn the_socket_is_free_once_the_first_is_gone() {
    let name = unique();
    let (listening, _) = first(&name);
    drop(listening);
    // Nobody answers, so the next start is the first: a socket left behind is no %%title%%.
    let (again, _) = first(&name);
    second(&name, Some(Path::new("Keeper.txt")));
    assert_eq!(heard(&again, 1).len(), 1);
}

#[test]
fn a_start_with_a_file_is_the_first_when_nothing_runs() {
    let result = claim(&unique(), Some(Path::new("ok.txt")), || {});
    assert!(matches!(result, Ok(Claim::First(_))));
}
