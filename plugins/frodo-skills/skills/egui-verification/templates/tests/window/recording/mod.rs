// A video of the app's window alone, for `mise run window:slow` and `window:tour` (or any run with
// `WINDOW_TESTS_RECORD` set): Windows' own capture of a window (`capture.rs`) and Media Foundation's own H.264
// encoder (`encoder.rs`), so no outside program. `recorder.rs` joins them on a thread of its own, and `steps.rs` writes
// the time of each step beside the video. `read_back.rs` reads a video's header back, for the tests.
#![expect(
    unsafe_code,
    reason = "Windows' capture and Media Foundation are COM calls, unsafe in the windows crate; only these tests make them"
)]
mod capture;
mod encoder;
mod read_back;
mod recorder;
mod steps;

pub use read_back::read_back;
pub use recorder::Recording;
