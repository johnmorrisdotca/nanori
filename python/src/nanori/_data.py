"""The data files, read the first time something needs them."""

from __future__ import annotations

from functools import cache
from importlib.resources import files
from typing import Any


def check_choice(name: str, value: object, allowed: tuple[str, ...]) -> None:
    """Nothing checks types when Python runs, and a misspelt value must not be taken as another one."""
    if not isinstance(value, str):
        raise TypeError(f"nanori: {name} must be a str; got {value!r}")
    if value not in allowed:
        raise ValueError(f'nanori: {name} must be {", ".join(allowed[:-1])} or {allowed[-1]}; got "{value}"')


@cache
def table(name: str) -> str:
    return (files("nanori") / "data" / f"{name}.txt").read_text(encoding="utf-8")


@cache
def lists() -> dict[str, Any]:
    import json

    data: dict[str, Any] = json.loads((files("nanori") / "data" / "lists.json").read_text(encoding="utf-8"))
    return data
