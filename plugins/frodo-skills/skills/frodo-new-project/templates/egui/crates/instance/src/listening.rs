// The first instance's side: a thread accepting second starts, each read on a thread of its own, so that one that says
// nothing holds up none.
use std::{
    io::{self, BufRead, BufReader, Read},
    path::PathBuf,
    sync::{
        Arc,
        atomic::{AtomicBool, Ordering},
        mpsc,
    },
    thread,
    time::Duration,
};

use interprocess::local_socket::{Listener, Stream, prelude::*};

/// How often the listener looks for a start, and for being told to stop.
const POLL: Duration = Duration::from_millis(25);

use crate::message::{LIMIT, parse};

/// What a second start handed over.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Handed {
    /// The file it was started with; none when it had none, or when it is of a %%title%% whose messages this one cannot
    /// read (its window comes to the front all the same).
    pub file: Option<PathBuf>,
}

/// The first %%title%%, listening for the others. Dropping it stops the listening and frees the socket.
#[derive(Debug)]
pub struct Listening {
    news: mpsc::Receiver<Handed>,
    stop: Arc<AtomicBool>,
    accepting: Option<thread::JoinHandle<()>>,
}

impl Listening {
    /// Accepts connections on `listener` from a thread of its own; `wake` is called as each second start is heard.
    pub(crate) fn start(listener: Listener, wake: impl Fn() + Send + Sync + 'static) -> io::Result<Self> {
        let (sender, news) = mpsc::channel();
        let stop = Arc::new(AtomicBool::new(false));
        let stopping = Arc::clone(&stop);
        let wake: Arc<dyn Fn() + Send + Sync> = Arc::new(wake);
        let accepting = thread::Builder::new()
            .name("listen for a second %%title%%".to_owned())
            .spawn(move || {
                while !stopping.load(Ordering::SeqCst) {
                    match listener.accept() {
                        // Nobody is there: looked again shortly, which is also when a stop is noticed.
                        Err(error) if error.kind() == io::ErrorKind::WouldBlock => thread::sleep(POLL),
                        Ok(stream) => {
                            let (sender, wake) = (sender.clone(), Arc::clone(&wake));
                            // A thread that cannot start drops the connection: that start is not heard.
                            thread::Builder::new()
                                .name("hear a second %%title%%".to_owned())
                                .spawn(move || hear(stream, &sender, wake.as_ref()))
                                .ok();
                        }
                        Err(_) => thread::sleep(Duration::from_millis(100)),
                    }
                }
            })?;
        Ok(Self {
            news,
            stop,
            accepting: Some(accepting),
        })
    }

    /// What was handed over since this was last asked, in the order it came, taken without waiting.
    #[must_use]
    pub fn take(&self) -> Vec<Handed> {
        self.news.try_iter().collect()
    }
}

impl Drop for Listening {
    /// The thread is told to stop and waited for (a few milliseconds), so that the socket is free once this is gone.
    fn drop(&mut self) {
        self.stop.store(true, Ordering::SeqCst);
        if let Some(accepting) = self.accepting.take() {
            accepting.join().ok();
        }
    }
}

/// Reads a start's line and passes on what it says, as far as it is %%title%%'s.
fn hear(stream: Stream, sender: &mpsc::Sender<Handed>, wake: &(dyn Fn() + Send + Sync)) {
    let mut line = String::new();
    let mut reader = BufReader::new(stream.take(LIMIT));
    if reader.read_line(&mut line).is_err() {
        return;
    }
    if let Some(handed) = parse(&line) {
        sender.send(handed).ok();
        wake();
    }
}
