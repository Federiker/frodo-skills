mod telemetry;

pub use telemetry::{Config, Error, Guard, init};

#[cfg(test)]
#[path = "../tests/unit/tests.rs"]
mod tests;
