//! Benchmarks for the greeting (`mise run bench`): compared by hand between commits.
use divan::black_box;

fn main() {
    divan::main();
}

#[divan::bench]
fn short_name() -> Result<String, %%snake%%_core::GreetingError> {
    %%snake%%_core::greeting(black_box("  Ada "))
}

#[divan::bench]
fn long_name() -> Result<String, %%snake%%_core::GreetingError> {
    let name = format!("  {} ", "Ada ".repeat(250));
    %%snake%%_core::greeting(black_box(&name))
}
