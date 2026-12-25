"""The data files, read the first time something needs them."""

from __future__ import annotations

from functools import cache
from importlib.resources import files
from typing import Any


@cache
def table(name: str) -> str:
    return (files("nanori") / "data" / f"{name}.txt").read_text(encoding="utf-8")


@cache
def lists() -> dict[str, Any]:
    import json

    data: dict[str, Any] = json.loads((files("nanori") / "data" / "lists.json").read_text(encoding="utf-8"))
    return data
