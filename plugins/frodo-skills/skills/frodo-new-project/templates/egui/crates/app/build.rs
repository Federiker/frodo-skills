//! Puts the icon and the version into the Windows program, so Explorer, the taskbar and the installer show them:
//! fills in assets/app.rc (the version from Cargo.toml, the icon's full path) and compiles it. Elsewhere the
//! resource is not attempted.

use std::{env, fs, path::Path};

fn main() {
    println!("cargo::rerun-if-changed=assets/app.rc");
    println!("cargo::rerun-if-changed=assets/icon.ico");
    if let Err(problem) = embed() {
        println!("cargo::error=The program's icon and version could not be embedded: {problem}");
    }
}

fn embed() -> Result<(), String> {
    let manifest = env::var("CARGO_MANIFEST_DIR").map_err(|error| error.to_string())?;
    let out = env::var("OUT_DIR").map_err(|error| error.to_string())?;
    let version = env::var("CARGO_PKG_VERSION").map_err(|error| error.to_string())?;
    let template = fs::read_to_string(Path::new(&manifest).join("assets/app.rc")).map_err(|error| error.to_string())?;
    let icon = Path::new(&manifest).join("assets/icon.ico").display().to_string().replace('\\', "\\\\");
    let script = template
        .replace("{{VERSION}}", &version)
        .replace("{{VERSION_COMMA}}", &version_numbers(&version))
        .replace("{{ICON}}", &icon);
    let filled = Path::new(&out).join("app.rc");
    fs::write(&filled, script).map_err(|error| error.to_string())?;
    embed_resource::compile(&filled, embed_resource::NONE).manifest_optional().map_err(|failure| failure.to_string())
}

/// The version as a resource script wants it: four numbers, `1,2,3,0` for `1.2.3` (a pre-release's suffix dropped).
fn version_numbers(version: &str) -> String {
    let core = version.split(['-', '+']).next().unwrap_or_default();
    let mut numbers: Vec<&str> = core.split('.').collect();
    numbers.resize(3, "0");
    numbers.push("0");
    numbers.join(",")
}
