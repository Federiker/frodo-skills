"""The greeting: the scaffold's sample, to be replaced by the project's first real code."""


def greeting(name: str) -> str:
    """Return the greeting for a name, without its surrounding whitespace.

    Raises:
        ValueError: The name is empty or only whitespace.
    """
    trimmed = name.strip()
    if not trimmed:
        message = "A name is needed."
        raise ValueError(message)
    return f"Hello, {trimmed}!"
