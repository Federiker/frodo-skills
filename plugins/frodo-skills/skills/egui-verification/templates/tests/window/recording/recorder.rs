// The recording of one test's window: a thread of its own takes the capture's newest frame thirty times a second and
// gives it to the encoder, so the test's pace is not disturbed. It starts when the window is found and ends when the
// test does, however it ends (the drop), and the file is finished.
use std::{
    collections::HashSet,
    env, fs,
    path::{Path, PathBuf},
    sync::{
        Arc, Mutex,
        atomic::{AtomicBool, Ordering},
        mpsc,
    },
    thread::{self, JoinHandle},
    time::{Duration, Instant},
};

use super::{
    capture::{Capture, Frame},
    encoder::{Encoder, FRAME_RATE},
    steps::Steps,
};
use crate::{outcome::Outcome, pace::pace};

/// The variable that asks for a recording at any pace.
const RECORD: &str = "WINDOW_TESTS_RECORD";

/// How long the first frame may take to come.
const FIRST_FRAME: Duration = Duration::from_secs(10);

/// A recording in progress.
pub struct Recording {
    path: PathBuf,
    steps: Arc<Steps>,
    stop: Arc<AtomicBool>,
    worker: Option<JoinHandle<Result<(), String>>>,
}

impl Recording {
    /// Whether this run records: at a person's pace, or when `WINDOW_TESTS_RECORD` is set.
    pub fn wanted() -> bool {
        pace().is_some() || env::var_os(RECORD).is_some()
    }

    /// Starts recording the window with the handle `window`, into `tmp/window-videos/<test name>.mp4`, with its steps
    /// in `<test name>.steps.txt`; returns once the first frame is in, which is the video's start.
    pub fn start(window: isize) -> Outcome<Self> {
        // The workspace's own `tmp/`, by its lock file.
        let root = Path::new(env!("CARGO_MANIFEST_DIR"))
            .ancestors()
            .find(|folder| folder.join("Cargo.lock").exists())
            .ok_or("the workspace's folder was not found")?;
        let folder = root.join("tmp/window-videos");
        fs::create_dir_all(&folder)?;
        let name = file_name();
        let path = folder.join(format!("{name}.mp4"));
        let stop = Arc::new(AtomicBool::new(false));
        let (told, ready) = mpsc::channel();
        let worker = {
            let (path, stop) = (path.clone(), stop.clone());
            thread::Builder::new()
                .name("window-recording".into())
                .spawn(move || record(window, &path, &stop, &told))?
        };
        let start = match ready.recv() {
            Ok(Ok(start)) => start,
            Ok(Err(error)) => return Err(format!("the window could not be recorded: {error}").into()),
            Err(_) => return Err("the recording thread ended before it began".into()),
        };
        let steps = Arc::new(Steps::create(&folder.join(format!("{name}.steps.txt")), start)?);
        Ok(Self {
            path,
            steps,
            stop,
            worker: Some(worker),
        })
    }

    /// Notes that the step `what` starts now.
    pub fn mark(&self, what: &str) {
        self.steps.mark(what);
    }

    /// Ends the recording, finishes the file and says where it is.
    pub fn stop(mut self) -> Outcome<PathBuf> {
        self.end()?;
        Ok(self.path.clone())
    }

    fn end(&mut self) -> Outcome {
        self.stop.store(true, Ordering::Release);
        match self.worker.take() {
            Some(worker) => worker
                .join()
                .map_err(|_| "the recording thread panicked")?
                .map_err(Into::into),
            None => Ok(()),
        }
    }
}

impl Drop for Recording {
    fn drop(&mut self) {
        if let Err(error) = self.end() {
            eprintln!("The recording {} did not end well: {error}", self.path.display());
        }
    }
}

/// What the recording's thread has once the capture and the encoder have begun.
struct Began {
    capture: Capture,
    encoder: Encoder,
    /// The picture the next frame is written on, of the video's size.
    canvas: Vec<u8>,
    size: (u32, u32),
    /// The first frame, which is the video's start.
    first: Frame,
}

/// The recording's work, on its thread: sends the video's start once the first frame is in, then writes frames until
/// told to stop.
fn record(
    window: isize,
    path: &Path,
    stop: &AtomicBool,
    told: &mpsc::Sender<Result<Instant, String>>,
) -> Result<(), String> {
    let began = || -> Outcome<Began> {
        let mut capture = Capture::start(window)?;
        // Even sizes: the encoder takes no others.
        let (width, height) = capture.size();
        let size = (width / 2 * 2, height / 2 * 2);
        let waited = Instant::now();
        let first = loop {
            if let Some(frame) = capture.newest()? {
                break frame;
            }
            if waited.elapsed() > FIRST_FRAME {
                return Err("no frame of the window came".into());
            }
            thread::sleep(Duration::from_millis(10));
        };
        let encoder = Encoder::create(path, size.0, size.1)?;
        let canvas = vec![0; size.0 as usize * size.1 as usize * 4];
        Ok(Began {
            capture,
            encoder,
            canvas,
            size,
            first,
        })
    };
    let Began {
        mut capture,
        encoder,
        mut canvas,
        size,
        first,
    } = match began() {
        Ok(all) => all,
        Err(error) => {
            let error = error.to_string();
            let _ = told.send(Err(error.clone()));
            return Err(error);
        }
    };
    let start = Instant::now();
    let _ = told.send(Ok(start));
    blit(&first, &mut canvas, size);
    let period = Duration::from_secs(1) / FRAME_RATE;
    let mut next = start;
    let result = (|| -> Outcome {
        loop {
            if let Some(frame) = capture.newest()? {
                blit(&frame, &mut canvas, size);
            }
            encoder.write(&canvas, start.elapsed())?;
            if stop.load(Ordering::Acquire) {
                return Ok(());
            }
            next += period;
            match next.checked_duration_since(Instant::now()) {
                Some(wait) => thread::sleep(wait),
                // Behind: go on from now, not in a hurry to catch up.
                None => next = Instant::now(),
            }
        }
    })();
    drop(capture);
    let finished = encoder.finish();
    result.and(finished).map_err(|error| error.to_string())
}

/// Copies `frame` into the canvas of `size`, from the top left: black where the frame is smaller, cut where it is larger
/// (the window was resized after the video began).
fn blit(frame: &Frame, canvas: &mut [u8], size: (u32, u32)) {
    canvas.fill(0);
    let width = frame.width.min(size.0) as usize * 4;
    for y in 0..frame.height.min(size.1) as usize {
        let from = y * frame.width as usize * 4;
        let to = y * size.0 as usize * 4;
        canvas[to..to + width].copy_from_slice(&frame.bgra[from..from + width]);
    }
}

/// The running test's name for its files: its function's, a number after it when the test records again (a test that
/// starts the app twice).
fn file_name() -> String {
    static USED: Mutex<Option<HashSet<String>>> = Mutex::new(None);
    let current = thread::current();
    let test = current.name().unwrap_or("window-test");
    let base: String = test
        .rsplit("::")
        .next()
        .unwrap_or(test)
        .chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || c == '_' || c == '-' {
                c
            } else {
                '_'
            }
        })
        .collect();
    let mut used = USED.lock().unwrap_or_else(std::sync::PoisonError::into_inner);
    let used = used.get_or_insert_with(HashSet::new);
    let mut name = base.clone();
    let mut number = 1;
    while !used.insert(name.clone()) {
        number += 1;
        name = format!("{base}-{number}");
    }
    name
}
