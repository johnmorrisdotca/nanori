"""Helpers for names a person typed."""

from __future__ import annotations

import re
import unicodedata
from collections.abc import Callable

from ._entries import variant_of
from ._jsre import SPACE, trim
from ._kana import is_kana, is_kanji_char, normalize_width
from ._selectors import characters, without_selectors
from ._types import GivenNameCheck, KanjiList, Problem

_SPACE = re.compile(f"[{SPACE}]")
_APART = re.compile("[ぁ-ゖゝァ-ヺヽ][\u3099\u309a]")


def to_standard_forms(text: str) -> str:
    """Old and variant kanji forms turned into the standard form: 髙 becomes 高, 﨑 becomes 崎, 邊 becomes 辺."""
    variants = variant_of()
    return "".join(variants.get(without_selectors(ch), ch) for ch in characters(text))


def same_name(a: str, b: str) -> bool:
    """True when two spellings differ only in old kanji forms, spaces, width or how a voicing mark is stored."""

    def key(name: str) -> str:
        return to_standard_forms(_SPACE.sub("", without_selectors(normalize_width(name))))

    return key(a) == key(b)


def check_given_characters(text: str, kanji_list: Callable[[str], KanjiList]) -> GivenNameCheck:
    joined = _APART.sub(lambda m: unicodedata.normalize("NFC", m[0]), without_selectors(text))
    problems = []
    for ch in _SPACE.sub("", joined):
        if is_kana(ch) or ch in "ー々ゝゞヽヾ":
            continue
        if not is_kanji_char(ch):
            problems.append(Problem(ch, "not kanji or kana"))
        elif kanji_list(ch) == "other":
            problems.append(Problem(ch, "not on the jōyō or jinmeiyō lists"))
    return GivenNameCheck(not problems and len(trim(text)) > 0, tuple(problems))
