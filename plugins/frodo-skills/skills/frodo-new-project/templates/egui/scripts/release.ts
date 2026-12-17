// Builds %%title%% for release on Windows, for x64 and for arm64 (Windows on ARM), and copies into dist/ the
// bare program and its NSIS installer (an .exe; no MSI) for each, named by version and architecture:
// %%name%%-<version>-x64.exe, %%name%%-<version>-x64-setup.exe, %%name%%-<version>-arm64.exe and
// %%name%%-<version>-arm64-setup.exe. The version is the workspace's, set in the root Cargo.toml.
// `mise run release -- --x64` or `-- --arm64` builds one architecture only.
//
// Each architecture is a `cargo build --release --target <triple>` of the app, then cargo-packager's NSIS installer
// from it (crates/app/Cargo.toml, [package.metadata.packager]; cargo-packager fetches NSIS itself the first time).
// Before building, it checks what each architecture needs, so that a missing piece is named instead of failing deep
// in cargo: the Rust target (added with rustup when the pinned toolchain lacks it) and Visual Studio's MSVC build
// tools for it (found with vswhere). Of dist/ it replaces only the files this run writes. Nothing is signed.
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";

interface Architecture {
  /** Its name in the files' names and in the option that picks it (`--x64`, `--arm64`). */
  name: string;
  /** The Rust target. */
  triple: string;
  /** The Visual Studio component with its MSVC compilers and libraries, and its name in each Visual Studio Installer. */
  component: { id: string; vs2026: string; vs2022: string };
}

const ARCHITECTURES: Architecture[] = [
  {
    name: "x64",
    triple: "x86_64-pc-windows-msvc",
    component: {
      id: "Microsoft.VisualStudio.Component.VC.Tools.x86.x64",
      vs2026: "MSVC Build Tools for x64/x86 (Latest)",
      vs2022: "MSVC v143 - VS 2022 C++ x64/x86 build tools (Latest)",
    },
  },
  {
    name: "arm64",
    triple: "aarch64-pc-windows-msvc",
    component: {
      id: "Microsoft.VisualStudio.Component.VC.Tools.ARM64",
      vs2026: "MSVC Build Tools for ARM64/ARM64EC (Latest)",
      vs2022: "MSVC v143 - VS 2022 C++ ARM64/ARM64EC build tools (Latest)",
    },
  },
];

/** The app's crate, and its program's name without `.exe` (crates/app/Cargo.toml's [[bin]]). */
const CRATE = "%%snake%%_app";
const PROGRAM = "%%name%%";

const root = join(import.meta.dir, "..");
const dist = join(root, "dist");
/** What this run has put in dist/, listed at the end, or after a failure. */
const written: string[] = [];

try {
  release(process.argv.slice(2));
} catch (error) {
  console.error(`\n${error instanceof Error ? error.message : String(error)}`);
  if (written.length > 0) console.error(`Already in dist/:\n${written.join("\n")}`);
  process.exit(1);
}

function release(options: string[]) {
  const architectures = chosenArchitectures(options);
  if (process.platform !== "win32") throw new Error("mise run release builds the Windows program: run it on Windows.");
  const version = workspaceVersion(readFileSync(join(root, "Cargo.toml"), "utf8"));
  for (const architecture of architectures) {
    ensureRustTarget(architecture.triple);
    checkBuildTools(architecture);
  }

  mkdirSync(dist, { recursive: true });
  for (const architecture of architectures) {
    const names = distNames(version, architecture);
    removeFromDist(names.program);
    removeFromDist(names.installer);
  }

  const targetFolder = cargoTargetFolder();
  for (const architecture of architectures) {
    const built = build(architecture, join(targetFolder, architecture.triple, "release"));
    const names = distNames(version, architecture);
    copyIntoDist(built.program, names.program);
    copyIntoDist(built.installer, names.installer);
  }
  console.log(`\n%%title%% ${version}, ${architectures.map(({ name }) => name).join(" and ")}, unsigned:`);
  console.log(written.join("\n"));
}

/** The architectures the options pick: `--x64`, `--arm64`, or both when neither is given. */
function chosenArchitectures(options: string[]): Architecture[] {
  const known = new Set(ARCHITECTURES.map(({ name }) => `--${name}`));
  const unknown = options.filter((option) => !known.has(option));
  if (unknown.length > 0) {
    throw new Error(`Unknown option ${unknown.join(" ")}: release takes only ${[...known].join(" or ")}.`);
  }
  const chosen = ARCHITECTURES.filter(({ name }) => options.includes(`--${name}`));
  return chosen.length > 0 ? chosen : ARCHITECTURES;
}

/** The workspace's version, from the root Cargo.toml's [workspace.package]. */
function workspaceVersion(cargoToml: string): string {
  const version = (Bun.TOML.parse(cargoToml) as { workspace?: { package?: { version?: unknown } } }).workspace?.package
    ?.version;
  if (typeof version !== "string" || !/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(version)) {
    throw new Error(`The root Cargo.toml's [workspace.package] has no version such as 1.2.3: ${String(version)}.`);
  }
  return version;
}

/** The names of an architecture's program and installer in dist/. */
function distNames(version: string, architecture: Architecture) {
  const stem = `%%name%%-${version}-${architecture.name}`;
  return { program: `${stem}.exe`, installer: `${stem}-setup.exe` };
}

/** Adds the Rust target with rustup when the toolchain pinned in rust-toolchain.toml lacks it. */
function ensureRustTarget(triple: string) {
  const listed = spawnSync("rustup", ["target", "list", "--installed"], { cwd: root, encoding: "utf8" });
  if (listed.error || listed.status !== 0) {
    const reason = listed.error?.message ?? listed.stderr.trim();
    throw new Error(`rustup target list --installed failed (is rustup installed? README, Requirements): ${reason}`);
  }
  if (listed.stdout.split(/\r?\n/).some((line) => line.trim() === triple)) return;
  console.log(`The Rust target ${triple} is missing; adding it: rustup target add ${triple}`);
  const added = spawnSync("rustup", ["target", "add", triple], { cwd: root, stdio: "inherit" });
  if (added.error || added.status !== 0) {
    throw new Error(`rustup could not add the Rust target ${triple}: run \`rustup target add ${triple}\` in ${root}.`);
  }
}

/** Fails, naming the component to install, when no Visual Studio has the architecture's MSVC build tools. */
function checkBuildTools({ name, component }: Architecture) {
  const programFiles = process.env["ProgramFiles(x86)"] ?? "C:\\Program Files (x86)";
  const vswhere = join(programFiles, "Microsoft Visual Studio", "Installer", "vswhere.exe");
  const add =
    `in the Visual Studio Installer, Modify, Individual components, add "${component.vs2026}" ` +
    `(Visual Studio 2026) or "${component.vs2022}" (Visual Studio 2022), id ${component.id}`;
  if (!existsSync(vswhere)) {
    throw new Error(`The ${name} build needs Visual Studio or its Build Tools, and there is no ${vswhere}: ${add}.`);
  }
  const found = spawnSync(vswhere, ["-products", "*", "-requires", component.id, "-property", "installationPath"], {
    encoding: "utf8",
  });
  if (found.error || found.status !== 0) {
    throw new Error(`vswhere failed: ${found.error?.message ?? found.stderr.trim()}`);
  }
  if (found.stdout.trim() === "") {
    throw new Error(`The ${name} build needs Visual Studio's MSVC build tools for ${name}, which are missing: ${add}.`);
  }
}

/** Removes an earlier copy of one of this run's files from dist/, and nothing else. */
function removeFromDist(name: string) {
  const file = join(dist, name);
  try {
    rmSync(file, { force: true });
  } catch (error) {
    throw new Error(`${file} cannot be replaced (is it running?): ${error instanceof Error ? error.message : error}`);
  }
}

/** Cargo's target folder (`target/`, unless CARGO_TARGET_DIR or a Cargo configuration moves it). */
function cargoTargetFolder(): string {
  const metadata = spawnSync("cargo", ["metadata", "--no-deps", "--format-version", "1"], {
    cwd: root,
    encoding: "utf8",
  });
  if (metadata.error || metadata.status !== 0) {
    throw new Error(`cargo metadata failed: ${metadata.error?.message ?? metadata.stderr.trim()}`);
  }
  return (JSON.parse(metadata.stdout) as { target_directory: string }).target_directory;
}

/** Runs a command in the repository, its output shown, failing with a sentence when it fails. */
function run(what: string, command: string, args: string[]) {
  console.log(`\n== ${what}: ${command} ${args.join(" ")}`);
  const result = spawnSync(command, args, { cwd: root, stdio: "inherit" });
  if (result.error || result.status !== 0) {
    throw new Error(`${what} failed${result.error ? `: ${result.error.message}` : "."}`);
  }
}

/** One architecture's release build and its NSIS installer; returns both. */
function build(architecture: Architecture, output: string) {
  const program = join(output, `${PROGRAM}.exe`);
  // Removed first, so that the program found afterwards is this build's: an unchanged one keeps its old date.
  rmSync(program, { force: true });
  const started = Date.now();
  run(`${architecture.name} build`, "cargo", ["build", "--release", "--target", architecture.triple, "-p", CRATE]);
  run(`${architecture.name} installer`, "cargo", [
    "packager",
    "--release",
    "--target",
    architecture.triple,
    "--packages",
    CRATE,
    "--formats",
    "nsis",
  ]);

  const installers = existsSync(output)
    ? readdirSync(output)
        .filter((name) => name.endsWith("-setup.exe"))
        .map((name) => join(output, name))
        .filter((file) => statSync(file).mtimeMs >= started)
    : [];
  const [installer] = installers;
  if (!existsSync(program)) throw new Error(`The ${architecture.name} build wrote no ${program}.`);
  if (installers.length !== 1 || !installer) {
    throw new Error(`The ${architecture.name} build wrote ${installers.length} installers in ${output}, not one.`);
  }
  return { program, installer };
}

function copyIntoDist(source: string, name: string) {
  const destination = join(dist, name);
  copyFileSync(source, destination);
  written.push(`${destination}  ${megabytes(statSync(destination).size)}`);
}

function megabytes(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
