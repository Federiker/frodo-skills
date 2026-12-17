use %%snake%%_core::greeting;

pub const USAGE: &str = "Usage: %%name%% <name>";

/// What a run prints and its exit code, kept apart from the process so it can be tested.
#[derive(Debug, PartialEq, Eq)]
pub struct Outcome {
    pub code: u8,
    pub output: Option<String>,
    pub error: Option<String>,
}

impl Outcome {
    fn success(output: String) -> Self {
        Self { code: 0, output: Some(output), error: None }
    }

    fn failure(code: u8, error: String) -> Self {
        Self { code, output: None, error: Some(error) }
    }
}

#[must_use]
pub fn run(args: impl IntoIterator<Item = String>) -> Outcome {
    let args: Vec<String> = args.into_iter().collect();
    if args.iter().any(|arg| arg == "--help" || arg == "-h") {
        return Outcome::success(USAGE.to_owned());
    }
    let [name] = args.as_slice() else {
        return Outcome::failure(2, USAGE.to_owned());
    };
    match greeting(name) {
        Ok(text) => Outcome::success(text),
        Err(error) => Outcome::failure(1, error.to_string()),
    }
}
