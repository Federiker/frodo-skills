use crate::run::{Outcome, USAGE, run};

fn args(values: &[&str]) -> Vec<String> {
    values.iter().map(|value| (*value).to_owned()).collect()
}

#[test]
fn prints_the_usage_for_help() {
    assert_eq!(run(args(&["--help"])).output.as_deref(), Some(USAGE));
}

#[test]
fn greets_the_name_given() {
    assert_eq!(
        run(args(&["Ada"])),
        Outcome { code: 0, output: Some("Hello, Ada!".to_owned()), error: None }
    );
}

#[test]
fn fails_with_the_usage_without_exactly_one_name() {
    assert_eq!(run(args(&[])).code, 2);
    assert_eq!(run(args(&["Ada", "Grace"])).code, 2);
}

#[test]
fn reports_the_core_errors() {
    let outcome = run(args(&[" "]));
    assert_eq!(outcome.code, 1);
    assert_eq!(outcome.error.as_deref(), Some("a name is needed"));
}
