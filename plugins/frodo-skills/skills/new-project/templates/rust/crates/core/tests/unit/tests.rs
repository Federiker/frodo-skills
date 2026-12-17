use proptest::prelude::*;

use crate::{GreetingError, greeting};

#[test]
fn greets_a_trimmed_name() {
    assert_eq!(greeting("  Ada ").unwrap(), "Hello, Ada!");
}

#[test]
fn refuses_an_empty_name() {
    let error = greeting("   ").unwrap_err();
    assert_eq!(error, GreetingError::EmptyName);
    assert_eq!(error.to_string(), "a name is needed");
}

// Properties hold for every input proptest generates, not only the examples above. A failure is
// shrunk to its simplest case and kept in proptest-regressions/ (in Git) so it is tried first next time.
proptest! {
    #[test]
    fn greets_every_name_with_a_visible_character(
        before in r"\s*",
        core in r"\S(.*\S)?",
        after in r"\s*",
    ) {
        let name = format!("{before}{core}{after}");
        prop_assert_eq!(greeting(&name).unwrap(), format!("Hello, {core}!"));
    }

    #[test]
    fn refuses_every_name_made_only_of_whitespace(blank in r"\s*") {
        prop_assert_eq!(greeting(&blank).unwrap_err(), GreetingError::EmptyName);
    }
}
