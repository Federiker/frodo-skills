// Logging is global to a process; nextest (`mise run rust:test`) runs each test in its own.
use crate::{Config, init};

fn config(endpoint: Option<&str>, filter: &str) -> Config {
    Config {
        service_name: "tests".into(),
        endpoint: endpoint.map(Into::into),
        filter: filter.into(),
    }
}

#[test]
fn logs_without_an_endpoint_and_starts_only_once() {
    let guard = init(&config(None, "info")).unwrap();
    tracing::info!("logged to stderr");
    assert!(init(&config(None, "info")).is_err());
    drop(guard);
}

#[test]
fn exports_spans_to_an_endpoint() {
    let guard = init(&config(Some("http://127.0.0.1:1"), "debug")).unwrap();
    tracing::info_span!("probe").in_scope(|| tracing::debug!("inside the span"));
    drop(guard);
}

#[test]
fn refuses_a_filter_that_does_not_parse() {
    assert!(init(&config(None, "[[")).is_err());
}

#[test]
fn reads_its_configuration_from_the_environment() {
    let config = Config::from_env("tests");
    assert_eq!(config.service_name, "tests");
    assert_ne!(config.filter, "");
}
