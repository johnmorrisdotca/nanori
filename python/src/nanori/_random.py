"""Seeded random numbers: the same seed gives the same numbers here as in the JavaScript package."""

from __future__ import annotations

import secrets
import sys
from array import array
from bisect import bisect_right
from collections.abc import Callable, Sequence

Random = Callable[[], float]
"""A source of numbers in [0, 1)."""

_M = 0xFFFFFFFF


def _units(text: str) -> array[int]:
    """The UTF-16 code units of a text, which is what JavaScript's charCodeAt reads."""
    units = array("H", text.encode("utf-16-le", "surrogatepass"))
    if sys.byteorder == "big":
        units.byteswap()
    return units


def _hash(seed: str) -> tuple[int, int, int, int]:
    h1, h2, h3, h4 = 1779033703, 3144134277, 1013904242, 2773480762
    for k in _units(seed):
        h1 = h2 ^ (((h1 ^ k) * 597399067) & _M)
        h2 = h3 ^ (((h2 ^ k) * 2869860233) & _M)
        h3 = h4 ^ (((h3 ^ k) * 951274213) & _M)
        h4 = h1 ^ (((h4 ^ k) * 2716044179) & _M)
    h1 = ((h3 ^ (h1 >> 18)) * 597399067) & _M
    h2 = ((h4 ^ (h2 >> 22)) * 2869860233) & _M
    h3 = ((h1 ^ (h3 >> 17)) * 951274213) & _M
    h4 = ((h2 ^ (h4 >> 19)) * 2716044179) & _M
    return (h1 ^ h2 ^ h3 ^ h4, h2 ^ h1, h3 ^ h1, h4 ^ h1)


def create_random(seed: str | int | None = None) -> Random:
    """A seeded generator (sfc32). The same seed gives the same numbers on every machine and in JavaScript.

    An int is used as its decimal text, so 7 and "7" are the same. With no seed, one is drawn from the system.
    """
    if seed is not None and (isinstance(seed, bool) or not isinstance(seed, (str, int))):
        raise ValueError(f"nanori: seed must be a str or an int; got {seed!r}")
    a, b, c, d = _hash(secrets.token_hex(16) if seed is None else str(seed))

    def step() -> float:
        nonlocal a, b, c, d
        t = (a + b + d) & _M
        d = (d + 1) & _M
        a = b ^ (b >> 9)
        b = (c + (c << 3)) & _M
        c = ((c << 21) | (c >> 11)) & _M
        c = (c + t) & _M
        return t / 4294967296

    for _ in range(12):
        step()
    return step


def pick_weighted(cumulative: Sequence[float], random: Random) -> int:
    """An index into running totals of weights, chosen in proportion to each weight."""
    target = random() * (cumulative[-1] if cumulative else 0)
    return bisect_right(cumulative, target, 0, max(len(cumulative) - 1, 0))
