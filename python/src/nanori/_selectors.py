"""Variation selectors pick the shape a kanji is drawn in (葛 with U+E0100); it is the same name with or without one."""

from __future__ import annotations

import re

_SELECTORS = re.compile("[\ufe00-\ufe0f\U000e0100-\U000e01ef]")
_CHARACTERS = re.compile("(?s).[\ufe00-\ufe0f\U000e0100-\U000e01ef]*")


def without_selectors(text: str) -> str:
    return _SELECTORS.sub("", text)


def characters(text: str) -> list[str]:
    """The characters of a text, each with the selectors that follow it."""
    return _CHARACTERS.findall(text)
