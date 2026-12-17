import pytest

from %%snake%%_core import greeting


def test_greets_a_name_trimmed() -> None:
    assert greeting("  Ada ") == "Hello, Ada!"


def test_refuses_an_empty_name() -> None:
    with pytest.raises(ValueError, match=r"A name is needed\."):
        greeting("   ")
