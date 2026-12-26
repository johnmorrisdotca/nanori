"""Nanori 名乗り: realistic Japanese people from real names, and helpers for Japanese names.

>>> import nanori
>>> p = nanori.person(seed="demo", today="2026-12-07")
>>> p.name.kanji, p.name.katakana
('永野 貴子', 'ナガノ タカコ')

The functions here use the most common names, which load quickly. `nanori.full` has the same functions over every name.
"""

from __future__ import annotations

from ._data import lists
from ._dates import ERAS, EraSpan
from ._format import Honorific, PersonRow, Script, format_name, ruby, to_csv, to_json, to_rows, to_sql
from ._generator import REGIONS, Nanori, PersonStream
from ._kana import (
    compare_readings,
    expand_repeats,
    gojuon_key,
    is_hiragana,
    is_kana,
    is_kanji_char,
    is_katakana,
    normalize_kana,
    normalize_width,
    sort_by_reading,
    to_half_width_katakana,
    to_hiragana,
    to_katakana,
)
from ._names import same_name, to_standard_forms
from ._random import Random, create_random
from ._romaji import RomajiStyle, capitalize, from_romaji, romaji_key, to_romaji
from ._types import (
    Abstention,
    EdgeCase,
    Era,
    Family,
    FullName,
    Gender,
    GenderOption,
    GivenGender,
    GivenName,
    GivenNameCheck,
    KanjiInfo,
    KanjiList,
    KanjiPart,
    KanjiReading,
    NameKind,
    NamePart,
    NameReading,
    PeopleOptions,
    Person,
    PersonOptions,
    PickOptions,
    Problem,
    Rarity,
    ReadingCheck,
    ReadingFit,
    Region,
    Spelling,
    SplitAnalysis,
    SplitCandidate,
    SplitEvidence,
    SplitResult,
    Stats,
    Theme,
    Verdict,
)

core = Nanori(("surnames-core",), ("given-core",), ("kanji-core",), ("famous-core",))
"""The most common names."""
full = Nanori(
    ("surnames-core", "surnames-more"), ("given-core", "given-more"), ("kanji-all",), ("famous-core", "famous-more")
)
"""Every name the sources give."""

person = core.person
people = core.people
iter_people = core.iter_people
person_stream = core.person_stream
family = core.family
surname = core.surname
surnames = core.surnames
given_name = core.given_name
given_names = core.given_names
ways_to_write = core.ways_to_write
readings_of = core.readings_of
search = core.search
kanji_info = core.kanji_info
kanji_list = core.kanji_list
split_name = core.split_name
split_name_candidates = core.split_name_candidates
check_reading = core.check_reading
check_given_name = core.check_given_name
edge_cases = core.edge_cases
stats = core.stats


def dataset_version() -> str:
    """The fingerprint of the data, the same as the JavaScript package's DATASET_VERSION."""
    version: str = lists()["DATASET_VERSION"]
    return version


__version__ = "0.1.0"

__all__ = [
    "ERAS",
    "REGIONS",
    "Abstention",
    "EdgeCase",
    "Era",
    "EraSpan",
    "Family",
    "FullName",
    "Gender",
    "GenderOption",
    "GivenGender",
    "GivenName",
    "GivenNameCheck",
    "Honorific",
    "KanjiInfo",
    "KanjiList",
    "KanjiPart",
    "KanjiReading",
    "NameKind",
    "NamePart",
    "NameReading",
    "Nanori",
    "PeopleOptions",
    "Person",
    "PersonOptions",
    "PersonRow",
    "PersonStream",
    "PickOptions",
    "Problem",
    "Random",
    "Rarity",
    "ReadingCheck",
    "ReadingFit",
    "Region",
    "RomajiStyle",
    "Script",
    "Spelling",
    "SplitAnalysis",
    "SplitCandidate",
    "SplitEvidence",
    "SplitResult",
    "Stats",
    "Theme",
    "Verdict",
    "capitalize",
    "check_given_name",
    "check_reading",
    "compare_readings",
    "core",
    "create_random",
    "dataset_version",
    "edge_cases",
    "expand_repeats",
    "family",
    "format_name",
    "from_romaji",
    "full",
    "given_name",
    "given_names",
    "gojuon_key",
    "is_hiragana",
    "is_kana",
    "is_kanji_char",
    "is_katakana",
    "iter_people",
    "kanji_info",
    "kanji_list",
    "normalize_kana",
    "normalize_width",
    "people",
    "person",
    "person_stream",
    "readings_of",
    "romaji_key",
    "ruby",
    "same_name",
    "search",
    "sort_by_reading",
    "split_name",
    "split_name_candidates",
    "stats",
    "surname",
    "surnames",
    "to_csv",
    "to_half_width_katakana",
    "to_hiragana",
    "to_json",
    "to_katakana",
    "to_romaji",
    "to_rows",
    "to_sql",
    "to_standard_forms",
    "ways_to_write",
]
