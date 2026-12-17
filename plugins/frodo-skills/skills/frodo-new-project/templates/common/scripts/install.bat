@echo off
rem Sets up a Windows machine for %%title%%: mise and the pinned tools (mise.toml),
@@if rust
rem Rust through rustup (rust-toolchain.toml),
@@end
@@if lfs
rem Git LFS files,
@@end
@@if python
rem Python and its packages through uv,
@@end
@@if fakecloud !rust
rem Rust through rustup (mise builds fakecloud with it: there is no Windows release),
@@end
rem the Bun packages and the Git hooks. Safe to run again.
rem scripts/install.sh calls this script when run from Git Bash.
setlocal
cd /d "%~dp0.."

where mise >nul 2>nul
if not errorlevel 1 goto :have_mise
echo Installing mise ^(https://mise.jdx.dev^)...
winget install --id jdx.mise --exact --accept-source-agreements --accept-package-agreements
if errorlevel 1 goto :failed
call :refresh_path
where mise >nul 2>nul
if errorlevel 1 goto :not_on_path
:have_mise
@@if rust|fakecloud

where rustup >nul 2>nul
if not errorlevel 1 goto :have_rustup
echo Installing rustup ^(https://rustup.rs^)...
winget install --id Rustlang.Rustup --exact --accept-source-agreements --accept-package-agreements
if errorlevel 1 goto :failed
call :refresh_path
where rustup >nul 2>nul
if errorlevel 1 goto :not_on_path
:have_rustup
@@if rust

echo Installing the Rust toolchain in rust-toolchain.toml...
rustup toolchain install
if errorlevel 1 goto :failed
@@else

rustup default >nul 2>nul
if errorlevel 1 rustup default stable
if errorlevel 1 goto :failed
@@end
@@end

@@if fakecloud
echo Installing the tools in mise.toml ^(the first time, building fakecloud takes about half an hour^)...
@@else
echo Installing the tools in mise.toml...
@@end
mise trust --yes mise.toml
if errorlevel 1 goto :failed
mise install
if errorlevel 1 goto :failed
@@if lfs

git lfs version >nul 2>nul
if errorlevel 1 (
  echo Git LFS is missing: install Git for Windows with LFS ^(https://git-lfs.com^), then run this script again.
  goto :failed
)
git lfs install --local --skip-repo
if errorlevel 1 goto :failed
git lfs pull
if errorlevel 1 goto :failed
@@end

if not exist .env copy .env.example .env >nul
mise exec -- bun install
if errorlevel 1 goto :failed
@@if python
mise exec -- uv sync
if errorlevel 1 goto :failed
@@end
mise exec -- lefthook install
if errorlevel 1 goto :failed

echo.
echo Done. To use the pinned tools in every shell, add mise to it: https://mise.jdx.dev/getting-started.html
exit /b 0

:not_on_path
echo It was installed, but this window cannot find it yet: open a new terminal and run this script again.
goto :failed

:failed
echo Setup stopped: the step above failed.
exit /b 1

rem winget adds new programs to the user PATH, which only new terminals read; read it from the
rem registry (variables expanded) and add it to this window's PATH.
:refresh_path
for /f "usebackq delims=" %%P in (`powershell -NoProfile -Command "[Environment]::GetEnvironmentVariable('Path', 'User')"`) do set "PATH=%PATH%;%%P"
exit /b 0
