"""The types of what the package takes and gives back. Every result is a frozen dataclass."""

from __future__ import annotations

import sys
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date
from typing import TYPE_CHECKING, Any, Literal, TypedDict

# Needed when the program runs too, so that typing.get_type_hints can read the signatures.
if sys.version_info >= (3, 11):
    from typing import Unpack as Unpack
elif TYPE_CHECKING:
    from typing_extensions import Unpack as Unpack
else:

    class Unpack:
        def __class_getitem__(cls, item: Any) -> Any:
            return item


Gender = Literal["male", "female"]
GivenGender = Literal["male", "female", "unisex"]
GenderOption = Literal["male", "female", "unisex", "any"]
Era = Literal["meiji", "taisho", "showa", "heisei", "reiwa"]
Rarity = Literal["common", "mixed", "rare"]
Region = Literal["hokkaido", "tohoku", "kanto", "chubu", "kansai", "chugoku", "shikoku", "kyushu", "okinawa"]
Theme = Literal[
    "sea", "water", "sky", "seasons", "flowers", "plants", "light", "colours", "virtue", "wisdom",
    "strength", "peace", "beauty", "joy", "animals", "land", "treasure", "arts", "numbers", "birth-order",
]  # fmt: skip
KanjiList = Literal["joyo", "jinmeiyo", "other"]
NameKind = Literal["family", "given"]
Verdict = Literal["known", "plausible", "unlikely", "invalid"]
ReadingFit = Literal["known", "plausible", "mismatch"]
Abstention = Literal["invalid-input", "too-short", "reading-mismatch", "insufficient-evidence", "ambiguous"]


@dataclass(frozen=True)
class KanjiPart:
    """One character of a name and how it is read in this name."""

    char: str
    reading: str | None
    """None when the name is read as a whole (熟字訓, 明日香 あすか) or the split is not known."""
    meaning: str
    """A short English meaning (from Unihan), empty for kana and for kanji with none."""
    strokes: int | None
    list: KanjiList


@dataclass(frozen=True)
class NamePart:
    """A family name or a given name, written every way a form or a database may need."""

    kind: NameKind
    kanji: str
    hiragana: str
    katakana: str
    half_width_katakana: str
    romaji: str
    """Hepburn with long-vowel marks (Satō)."""
    ascii: str
    """Hepburn without marks (Sato)."""
    passport: str
    """As a Japanese passport writes it (SATO, HOMMA)."""
    parts: tuple[KanjiPart, ...]
    themes: tuple[Theme, ...]
    count: int
    """How many people in the source data carry this name with this reading: the weight it is picked by."""


@dataclass(frozen=True)
class GivenName(NamePart):
    """A given name, with who carries it."""

    gender: GivenGender
    """"male" or "female" when at least four in five of its bearers are; otherwise "unisex"."""
    male_share: float


@dataclass(frozen=True)
class FullName:
    """A whole name in each script, family name first, with a space between the two names."""

    kanji: str
    hiragana: str
    katakana: str
    half_width_katakana: str
    romaji: str
    ascii: str
    passport: str


@dataclass(frozen=True)
class Person:
    """A made-up person: a real family name and a real given name, with a birth date that fits the given name."""

    family: NamePart
    given: GivenName
    gender: Gender
    name: FullName
    birth_date: date
    age: int
    """Whole years on `today`."""
    region: Region | None = None

    @property
    def birth_year(self) -> int:
        return self.birth_date.year


@dataclass(frozen=True)
class Family:
    """Two parents and their children, all with one family name."""

    family: NamePart
    parents: tuple[Person, ...]
    children: tuple[Person, ...]


@dataclass(frozen=True)
class Spelling:
    """One way a name is written, found by its reading or by its kanji."""

    kanji: str
    hiragana: str
    romaji: str
    kind: NameKind
    gender: GivenGender | None
    """For given names: who carries it."""
    count: int


@dataclass(frozen=True)
class Stats:
    """What the data holds, in numbers."""

    family_names: int
    given_names: int
    male_names: int
    female_names: int
    unisex_names: int
    readings: int
    kanji: int
    themes: tuple[Theme, ...]
    family_name_coverage: float


@dataclass(frozen=True)
class NameReading:
    reading: str
    count: int


@dataclass(frozen=True)
class KanjiInfo:
    """What the data holds about one kanji."""

    char: str
    meaning: str
    strokes: int | None
    list: KanjiList
    name_readings: tuple[NameReading, ...]


@dataclass(frozen=True)
class SplitResult:
    """What split_name finds."""

    family: str
    given: str
    confidence: float
    """0 to 1: 1 only for a split given with a space, or a single clear split whose reading, if given, is known."""
    family_reading: str | None = None
    given_reading: str | None = None
    reading: ReadingFit | None = None
    """Only when a reading was given."""


@dataclass(frozen=True)
class SplitEvidence:
    separator: bool
    family_count: int
    given_count: int


@dataclass(frozen=True, kw_only=True)
class SplitCandidate(SplitResult):
    """One place a full name may be divided, with the counts behind it."""

    evidence: SplitEvidence


@dataclass(frozen=True)
class SplitAnalysis:
    """Ranked places to divide a name and a recommendation, or a reason to ask the person."""

    best: SplitCandidate | None
    candidates: tuple[SplitCandidate, ...]
    abstention: Abstention | None


@dataclass(frozen=True)
class KanjiReading:
    char: str
    reading: str


@dataclass(frozen=True)
class ReadingCheck:
    """Whether a furigana fits a written name."""

    verdict: Verdict
    parts: tuple[KanjiReading, ...] | None


@dataclass(frozen=True)
class Problem:
    char: str
    reason: str


@dataclass(frozen=True)
class GivenNameCheck:
    ok: bool
    problems: tuple[Problem, ...]


@dataclass(frozen=True)
class EdgeCase:
    case: str
    name: NamePart


class PickOptions(TypedDict, total=False):
    seed: str | int | None
    rarity: Rarity | None
    length: int | None
    themes: Sequence[Theme] | None


class PersonOptions(PickOptions, total=False):
    gender: GenderOption | None
    era: Era | None
    decade: int | None
    born: tuple[int, int] | None
    region: Region | None
    today: date | str | None
    dataset_version: str | None
    widen: bool
    avoid_famous: bool
    exclude: Sequence[str] | None


class PeopleOptions(PersonOptions, total=False):
    female_share: float
    unique: bool | Literal["written"]
