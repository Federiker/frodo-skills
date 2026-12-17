mod greeting;

pub use greeting::{GreetingError, greeting};

#[cfg(test)]
#[path = "../tests/unit/tests.rs"]
mod tests;
