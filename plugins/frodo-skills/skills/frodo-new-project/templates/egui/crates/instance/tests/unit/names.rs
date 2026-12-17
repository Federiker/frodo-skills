use crate::instance_name;

#[test]
fn the_name_holds_the_app_and_the_user() {
    assert_eq!(
        instance_name("com.example-writer.app", "ann"),
        "com.example-writer.app.ann.instance"
    );
}

#[test]
fn what_a_name_cannot_hold_is_made_an_underscore() {
    assert_eq!(instance_name("a/b", "DOMAIN\\Ann Lee"), "a_b.DOMAIN_Ann_Lee.instance");
}

#[test]
fn two_users_have_two_names() {
    assert_ne!(instance_name("app", "ann"), instance_name("app", "bob"));
}
