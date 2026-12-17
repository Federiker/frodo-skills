//! One %%title%% at a time: the first instance listens on a local socket (a named pipe on Windows), a second hands it
//! its file and ends. The app (`%%snake%%_app`) brings its window to the front.
mod claim;
mod error;
mod listening;
mod message;
mod socket;

pub use claim::{Claim, claim};
pub use error::Error;
pub use listening::{Handed, Listening};
pub use message::{LIMIT, VERSION};
pub use socket::instance_name;

#[cfg(test)]
#[path = "../tests/unit/tests.rs"]
mod tests;
