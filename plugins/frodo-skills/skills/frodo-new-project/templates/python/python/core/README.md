# %%name%%-core (Python)

The Python side's shared code, as a uv workspace package: the module
`%%snake%%_core` in `src/`, its tests in `tests/`.

- `uv run python -c "from %%snake%%_core import greeting; print(greeting('Ada'))"`
- `mise run py:test`, `py:coverage`, `py:lint`, `py:typecheck`
