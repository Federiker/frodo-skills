mod server;

pub use server::{GreetParams, Server};

#[cfg(test)]
#[path = "../tests/unit/tests.rs"]
mod tests;
