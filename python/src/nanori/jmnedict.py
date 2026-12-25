"""Every family and given name in JMnedict, by reading, for spellings beyond the names in the main data.

The data is JMnedict, the property of the Electronic Dictionary Research and Development Group, used under
CC BY-SA 4.0 and the Group's licence (https://www.edrdg.org/edrdg/licence.html). A page that shows it must say so:
JMNEDICT_CREDIT is the line to show. JMnedict has no counts, so nothing here is weighted or generated.
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from functools import cache
from typing import Literal

from ._data import check_choice, table
from ._jsre import SPACE, trim
from ._kana import is_kana, normalize_kana, normalize_width
from ._romaji import from_romaji, romaji_key, to_romaji
from ._selectors import without_selectors

__all__ = [
    "JMNEDICT_CREDIT",
    "DictionaryKind",
    "DictionaryName",
    "DictionaryStats",
    "dictionary_readings",
    "dictionary_stats",
    "dictionary_ways_to_write",
    "is_dictionary_name",
]

JMNEDICT_CREDIT = (
    "Names from JMnedict, the property of the Electronic Dictionary Research and Development Group, used under "
    "CC BY-SA 4.0 and the Group's licence (https://www.edrdg.org/edrdg/licence.html)."
)

DictionaryKind = Literal["family", "male", "female", "given"]
_KINDS: tuple[DictionaryKind, ...] = ("family", "male", "female", "given")
_SPACE = re.compile(f"[{SPACE}]")


@dataclass(frozen=True)
class DictionaryName:
    """One spelling of a name in JMnedict."""

    kanji: str
    hiragana: str
    romaji: str
    kind: DictionaryKind


@dataclass(frozen=True)
class DictionaryStats:
    readings: int
    spellings: int


@cache
def _rows() -> dict[str, list[list[str]]]:
    rows = {}
    for line in table("jmnedict").split("\n"):
        reading, *kinds = line.split("|")
        if reading:
            rows[reading] = [k.split(",") if k else [] for k in kinds]
    return rows


@cache
def _equivalents() -> dict[str, list[str]]:
    """Readings written with a repeat mark, by the reading spelled out."""
    found: dict[str, list[str]] = {}
    for reading in _rows():
        if re.search("[ゝゞヽヾ]", reading):
            found.setdefault(normalize_kana(reading), []).append(reading)
    return found


@cache
def _by_written() -> dict[str, list[tuple[str, int]]]:
    found: dict[str, list[tuple[str, int]]] = {}
    for reading, kinds in _rows().items():
        for kind, names in enumerate(kinds):
            for kanji in names:
                found.setdefault(kanji, []).append((reading, kind))
    return found


@cache
def _by_romaji() -> dict[str, list[str]]:
    """Readings by their loose romaji key, worked out the first time romaji matches no reading directly."""
    found: dict[str, list[str]] = {}
    for reading in _rows():
        found.setdefault(romaji_key(to_romaji(reading, "ascii")), []).append(reading)
    return found


def _make(reading: str, kanji: str, kind: int) -> DictionaryName:
    return DictionaryName(kanji, reading, to_romaji(reading), _KINDS[kind])


def dictionary_ways_to_write(reading: str, *, kind: DictionaryKind | None = None) -> list[DictionaryName]:
    """Every spelling JMnedict gives for a reading in kana or romaji."""
    if kind is not None:
        check_choice("kind", kind, _KINDS)
    text = trim(normalize_width(reading))
    plain = normalize_kana(_SPACE.sub("", text))
    kana = plain if is_kana(plain) else from_romaji(text)
    rows = _rows()
    readings: list[str] = []
    if kana:
        readings = ([kana] if kana in rows else []) + _equivalents().get(kana, [])
    if not is_kana(plain) and not readings:
        key = romaji_key(text)
        if key:
            readings = _by_romaji().get(key, [])
    return [
        _make(r, kanji, k)
        for r in readings
        for k, names in enumerate(rows[r])
        if not kind or _KINDS[k] == kind
        for kanji in names
    ]


def dictionary_readings(written: str, *, kind: DictionaryKind | None = None) -> list[DictionaryName]:
    """Every reading JMnedict gives for a written name."""
    if kind is not None:
        check_choice("kind", kind, _KINDS)
    found = _by_written()
    # as typed first: a few spellings are written in full-width letters
    typed = trim(written)
    name = typed if typed in found else without_selectors(normalize_width(typed))
    return [_make(r, name, k) for r, k in found.get(name, []) if not kind or _KINDS[k] == kind]


def is_dictionary_name(written: str, reading: str | None = None) -> bool:
    """True when JMnedict has this written name, with this reading when one is given."""
    found = dictionary_readings(written)
    if reading is None:
        return bool(found)
    kana = normalize_kana(_SPACE.sub("", reading))
    return any(normalize_kana(n.hiragana) == kana for n in found)


def dictionary_stats() -> DictionaryStats:
    rows = _rows()
    return DictionaryStats(len(rows), sum(len(names) for kinds in rows.values() for names in kinds))
