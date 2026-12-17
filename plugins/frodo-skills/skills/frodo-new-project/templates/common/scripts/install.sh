#!/usr/bin/env sh
# Sets up a macOS or Linux machine for %%title%%: mise and the pinned tools (mise.toml),
@@if rust
# Rust through rustup (rust-toolchain.toml),
@@end
@@if lfs
# Git LFS files,
@@end
@@if python
# Python and its packages through uv,
@@end
# the Bun packages and the Git hooks. Safe to run again.
# On Windows (Git Bash) it runs scripts/install.bat instead.
set -eu
cd "$(dirname "$0")/.."

# Git Bash (or MSYS/Cygwin) on Windows: the Windows script does the work, with winget.
case "$(uname -s)" in
  MINGW* | MSYS* | CYGWIN*) exec cmd //c "scripts\install.bat" ;;
esac

if ! command -v mise >/dev/null 2>&1; then
  echo "Installing mise (https://mise.jdx.dev)..."
  curl -fsSL https://mise.run | sh
  PATH="$HOME/.local/bin:$PATH"
fi
@@if rust

if ! command -v rustup >/dev/null 2>&1; then
  echo "Installing rustup (https://rustup.rs)..."
  curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y --default-toolchain none
  PATH="$HOME/.cargo/bin:$PATH"
fi
@@end
export PATH
@@if rust

echo "Installing the Rust toolchain in rust-toolchain.toml..."
rustup toolchain install
@@end

echo "Installing the tools in mise.toml..."
mise trust --yes mise.toml
mise install
@@if lfs

if git lfs version >/dev/null 2>&1; then
  git lfs install --local --skip-repo
  git lfs pull
else
  echo "Git LFS is missing: install it (https://git-lfs.com), then run this script again." >&2
  exit 1
fi
@@end

[ -f .env ] || cp .env.example .env
mise exec -- bun install
@@if python
mise exec -- uv sync
@@end
mise exec -- lefthook install

echo
echo "Done. To use the pinned tools in every shell, add mise to it: https://mise.jdx.dev/getting-started.html"
