mod database;
mod greetings;

pub use database::{MIGRATOR, Pool, open};
pub use greetings::{Greeting, add_greeting, list_greetings};

#[cfg(test)]
#[path = "../tests/unit/tests.rs"]
mod tests;
