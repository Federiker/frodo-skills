use std::{
    io::{self, Write},
    path::Path,
    thread,
    time::Duration,
};

use interprocess::local_socket::{ListenerNonblockingMode, ListenerOptions, Stream, prelude::*};

use crate::{Error, Listening, message::line, socket::socket};

/// How many times a start looks again when it finds no %%title%% and cannot be the first either, which is another start
/// that was first by a moment.
const ATTEMPTS: u32 = 8;

/// How long it waits between them.
const WAIT: Duration = Duration::from_millis(60);

/// What a start finds.
#[derive(Debug)]
pub enum Claim {
    /// This is the first %%title%%, and listens for the others.
    First(Listening),
    /// Another %%title%% was running: the file (if there was one) was handed to it, and this start has nothing more to do.
    Handed,
}

/// Becomes the one %%title%%, or hands `file` to the one running, on the local socket `name` ([`crate::instance_name`]).
/// A socket left by a %%title%% that was killed, where the system leaves one, is found stale (nothing answers on it) and
/// taken over. `wake` is called, from another thread, as each second start is heard, so that the first can look at
/// what [`Listening::take`] gives.
///
/// # Errors
///
/// [`Error::NotUnicode`] when the path is not text; [`Error::Name`] when the socket's name cannot be made;
/// [`Error::Hand`] when a %%title%% answers but takes nothing; [`Error::Listen`] when no %%title%% answers and the socket
/// cannot be listened on.
pub fn claim(name: &str, file: Option<&Path>, wake: impl Fn() + Send + Sync + 'static) -> Result<Claim, Error> {
    let message = line(file)?;
    let mut refused = None;
    for attempt in 0..ATTEMPTS {
        if attempt > 0 {
            thread::sleep(WAIT);
        }
        // A %%title%% is there when a connection is made.
        let connected = Stream::connect(socket(name).map_err(Error::Name)?);
        let stale = match connected {
            Ok(mut stream) => {
                stream
                    .write_all(message.as_bytes())
                    .and_then(|()| stream.flush())
                    .map_err(Error::Hand)?;
                return Ok(Claim::Handed);
            }
            // A socket file with nobody behind it: left by a %%title%% that was killed.
            Err(error) => error.kind() == io::ErrorKind::ConnectionRefused,
        };
        let listener = ListenerOptions::new()
            .name(socket(name).map_err(Error::Name)?)
            .nonblocking(ListenerNonblockingMode::Accept)
            .try_overwrite(stale)
            .create_sync();
        match listener {
            Ok(listener) => {
                return Listening::start(listener, wake)
                    .map(Claim::First)
                    .map_err(Error::Listen);
            }
            // Another start made it first, a moment before: it is a %%title%% to hand the file to on the next look.
            Err(error) if matches!(error.kind(), io::ErrorKind::AddrInUse | io::ErrorKind::PermissionDenied) => {
                refused = Some(error);
            }
            Err(error) => return Err(Error::Listen(error)),
        }
    }
    Err(Error::Listen(
        refused.unwrap_or_else(|| io::Error::from(io::ErrorKind::AddrInUse)),
    ))
}
