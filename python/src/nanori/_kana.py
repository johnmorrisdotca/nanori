"""Hiragana, katakana, half-width katakana, full-width letters and the order of the Japanese syllabary (gojūon)."""

from __future__ import annotations

import re
import unicodedata
from collections.abc import Callable, Iterable
from typing import TypeVar

from ._data import lists
from ._jsre import utf16_key

T = TypeVar("T")


def to_hiragana(text: str) -> str:
    """Katakana to hiragana. Half-width katakana are made full width first; anything else is kept."""
    out = []
    for ch in normalize_width(text):
        code = ord(ch)
        out.append(chr(code - 0x60) if 0x30A1 <= code <= 0x30F6 or code in (0x30FD, 0x30FE) else ch)
    return "".join(out)


def to_katakana(text: str) -> str:
    """Hiragana to katakana, as most forms ask for フリガナ (furigana)."""
    out = []
    for ch in normalize_width(text):
        code = ord(ch)
        out.append(chr(code + 0x60) if 0x3041 <= code <= 0x3096 or code in (0x309D, 0x309E) else ch)
    return "".join(out)


_HALF = "｡｢｣､･ｦｧｨｩｪｫｬｭｮｯｰｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ"
_FULL = "。「」、・ヲァィゥェォャュョッーアイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン"  # noqa: E501
_VOICED = "ガギグゲゴザジズゼゾダヂヅデドバビブベボヴ"
_VOICED_BASE = "カキクケコサシスセソタチツテトハヒフヘホウ"
_SEMI = "パピプペポ"
_SEMI_BASE = "ハヒフヘホ"


def to_half_width_katakana(text: str) -> str:
    """Any kana to half-width katakana (ｻﾄｳ), as some bank and government forms ask for."""
    out = []
    for ch in to_katakana(text):
        if (at := _FULL.find(ch)) >= 0:
            out.append(_HALF[at])
        elif (at := _VOICED.find(ch)) >= 0:
            out.append(_HALF[_FULL.index(_VOICED_BASE[at])] + "ﾞ")
        elif (at := _SEMI.find(ch)) >= 0:
            out.append(_HALF[_FULL.index(_SEMI_BASE[at])] + "ﾟ")
        else:
            out.append(" " if ch == "\u3000" else ch)
    return "".join(out)


_WIDTH = re.compile("[\uff01-\uff5e\uff61-\uff9f\u3000]")
_SPACES = re.compile(" {2,}")
_MARKED = re.compile("([ぁ-ゖゝァ-ヺヽ])([\u3099-\u309c])")


def _narrow(match: re.Match[str]) -> str:
    code = ord(match[0])
    if code <= 0x3000:
        return " "
    if code <= 0xFF5E:
        return chr(code - 0xFEE0)
    return (_FULL + "゛゜")[code - 0xFF61]


def _join(match: re.Match[str]) -> str:
    joined = unicodedata.normalize("NFC", match[1] + "\u3099\u309a"[(ord(match[2]) - 0x3099) % 2])
    return joined if len(joined) == 1 else match[0]


def normalize_width(text: str) -> str:
    """Half-width katakana to full width, full-width letters and spaces to ordinary ones, and runs of spaces to one.

    Kanji are never changed: old forms such as 髙 and 﨑 stay as they were typed.
    """
    return _MARKED.sub(_join, _SPACES.sub(" ", _WIDTH.sub(_narrow, text)))


_REPEAT = re.compile("([ぁ-ゖ])([ゝゞ]+)")


def expand_repeats(hiragana: str) -> str:
    """The repeat marks written out: すゞき is すずき."""

    def write(match: re.Match[str]) -> str:
        first = match[1]
        plain = unicodedata.normalize("NFD", first)[0]
        voiced = unicodedata.normalize("NFC", plain + "\u3099")
        return first + "".join(voiced if mark == "ゞ" and len(voiced) == 1 else plain for mark in match[2])

    return _REPEAT.sub(write, hiragana)


def normalize_kana(text: str) -> str:
    """Full-width hiragana with voicing marks joined and repeat marks expanded, for matching readings."""
    return expand_repeats(to_hiragana(text))


_HIRAGANA = re.compile("[ぁ-ゖゝゞー]+")
_KATAKANA = re.compile("[ァ-ヺーヽヾ]+")
_KANA = re.compile("[ぁ-ゖゝゞァ-ヺーヽヾ]+")


def is_hiragana(text: str) -> bool:
    """True when every character is hiragana (ー and ゝゞ count)."""
    return _HIRAGANA.fullmatch(text) is not None


def is_katakana(text: str) -> bool:
    """True when every character is full-width katakana (ー and ヽヾ count)."""
    return _KATAKANA.fullmatch(text) is not None


def is_kana(text: str) -> bool:
    """True when every character is hiragana or full-width katakana."""
    return _KANA.fullmatch(text) is not None


def is_kanji_char(ch: str) -> bool:
    """True when the character is a kanji (a CJK ideograph) or the repeat mark 々."""
    if len(ch) != 1:
        return False
    code = ord(ch)
    return any(first <= code <= last for first, last in lists()["kanjiChar"])


_SMALL = "ぁぃぅぇぉっゃゅょゎゕゖ"
_LARGE = "あいうえおつやゆよわかけ"
_VOWEL_OF = {
    ch: vowel
    for vowel, row in (
        ("あ", "あかさたなはまやらわがざだばぱぁゃゎ"),
        ("い", "いきしちにひみりぎじぢびぴぃ"),
        ("う", "うくすつぬふむゆるぐずづぶぷぅゅっゔ"),
        ("え", "えけせてねへめれげぜでべぺぇ"),
        ("お", "おこそとのほもよろをごぞどぼぽぉょ"),
    )
    for ch in row
}


def gojuon_key(reading: str) -> str:
    """The key a reading sorts by in gojūon order (あいうえお順). To sort a list, use sort_by_reading."""
    hira = list(normalize_kana(reading))
    base = []
    marks = []
    for i, ch in enumerate(hira):
        if ch == "ー":
            ch = _VOWEL_OF.get(hira[i - 1] if i else "", "ー")
        small = _SMALL.find(ch)
        large = _LARGE[small] if small >= 0 else ch
        # by UTF-16 unit, as the JavaScript version reads it: a character past U+FFFF sorts by its first half
        parts = utf16_key(unicodedata.normalize("NFD", large))
        base.append(chr(parts[0] << 8 | parts[1]))
        voice = (1 if parts[2:4] == b"\x30\x99" else 2) if len(parts) > 2 else 0
        marks.append(chr(0x30 + voice) + ("0" if small >= 0 else "1"))
    return "".join(base) + "\0" + "".join(marks)


def compare_readings(a: str, b: str) -> int:
    """-1, 0 or 1 as the first reading comes before, with or after the second in gojūon order."""
    ka, kb = utf16_key(gojuon_key(a)), utf16_key(gojuon_key(b))
    return (ka > kb) - (ka < kb)


def sort_by_reading(items: Iterable[T], reading: Callable[[T], str]) -> list[T]:
    """A new list in gojūon order of each item's reading."""
    return sorted(items, key=lambda item: utf16_key(gojuon_key(reading(item))))
