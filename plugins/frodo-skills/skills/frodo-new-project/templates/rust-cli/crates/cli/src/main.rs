//! The `%%name%%` program's entry point: only wiring, so the behaviour lives (and is tested) in `run.rs`.

mod run;

#[cfg(test)]
#[path = "../tests/unit/tests.rs"]
mod tests;

use std::process::ExitCode;

fn main() -> ExitCode {
    let outcome = run::run(std::env::args().skip(1));
    if let Some(output) = &outcome.output {
        println!("{output}");
    }
    if let Some(error) = &outcome.error {
        eprintln!("{error}");
    }
    ExitCode::from(outcome.code)
}
