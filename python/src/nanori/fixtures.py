"""Test cases for Japanese name fields, from the real names in the data."""

from __future__ import annotations

from dataclasses import dataclass

from . import core
from ._data import lists
from ._names import to_standard_forms
from ._types import NameKind

__all__ = ["FormFixtures", "form_fixtures"]


@dataclass(frozen=True)
class RareKanji:
    written: str
    reading: str
    standard: str


@dataclass(frozen=True)
class Widths:
    written: str
    inputs: tuple[str, ...]
    canonical: str


@dataclass(frozen=True)
class AmbiguousReadings:
    written: str
    kind: str
    readings: tuple[str, ...]


@dataclass(frozen=True)
class SortRow:
    written: str
    reading: str


@dataclass(frozen=True)
class SortOrder:
    input: tuple[SortRow, ...]
    expected: tuple[str, ...]
    """The written names in gojūon order."""


@dataclass(frozen=True)
class FormFixtures:
    dataset_version: str
    rare_kanji: tuple[RareKanji, ...]
    widths: tuple[Widths, ...]
    ambiguous_readings: tuple[AmbiguousReadings, ...]
    sort_order: SortOrder


_AMBIGUOUS: tuple[tuple[str, NameKind], ...] = (("中島", "family"), ("哲", "given"))
_UNSORTED = (
    ("長野", "ナガノ"),
    ("阪田", "ｻｶﾀ"),
    ("服部", "ﾊｯﾄﾘ"),
    ("太田", "オータ"),
    ("中野", "なかの"),
    ("坂田", "さかた"),
    ("阿部", "あべ"),
)


def form_fixtures() -> FormFixtures:
    """Cases for rare kanji, mixed-width furigana, ambiguous readings and sorting."""
    rare = {
        c.name.kanji: c.name.hiragana
        for c in core.edge_cases()
        if c.name.kind == "family" and any(p.list == "other" for p in c.name.parts)
    }
    for written in ("髙橋", "山﨑", "渡邊"):
        found = core.readings_of(written, kind="family")
        if found:
            rare[written] = found[0].hiragana
    return FormFixtures(
        lists()["DATASET_VERSION"],
        tuple(RareKanji(w, r, to_standard_forms(w)) for w, r in rare.items()),
        (
            Widths("鈴木", ("スズキ", "ｽｽﾞｷ", "スス\u3099キ", "スス゛キ"), "すずき"),
            Widths("服部", ("ハットリ", "ﾊｯﾄﾘ", "はットリ"), "はっとり"),
        ),
        tuple(AmbiguousReadings(w, k, tuple(s.hiragana for s in core.readings_of(w, kind=k))) for w, k in _AMBIGUOUS),
        SortOrder(
            tuple(SortRow(w, r) for w, r in _UNSORTED),
            ("阿部", "太田", "阪田", "坂田", "中野", "長野", "服部"),
        ),
    )
