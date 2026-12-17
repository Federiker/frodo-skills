use crate::commands::greet;

#[test]
fn greets_through_the_core() {
    assert_eq!(greet("Ada").unwrap(), "Hello, Ada!");
}

#[test]
fn returns_the_core_error_as_its_message() {
    assert_eq!(greet(" ").unwrap_err(), "a name is needed");
}
