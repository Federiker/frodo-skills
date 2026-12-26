// What a window test, or a step of one, comes to: its value, or what went wrong, said for the test's failure.
use std::error::Error;

/// A step's value, or why it failed: UI Automation's error, the file system's, or the harness's own words.
pub type Outcome<T = ()> = Result<T, Box<dyn Error>>;
