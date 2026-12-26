"""The rows of a data set, how they are read from text, and how a written name is compared."""

from __future__ import annotations

import re
from functools import cache

from ._data import lists, table
from ._jsre import SPACE, utf16_key
from ._kana import normalize_kana, normalize_width
from ._selectors import without_selectors
from ._types import GivenName, NamePart


class Entry:
    """One name with one reading, as the data holds it."""

    __slots__ = (
        "count", "decades", "f", "fame", "fit", "given_name", "item", "kana", "kanji", "key", "kind", "m", "part",
        "pieces", "regions", "romaji_key", "themes",
    )  # fmt: skip

    def __init__(self, kind: str, kanji: str, reading: str) -> None:
        self.kind = kind
        self.kanji = kanji
        self.pieces = reading.split(".") if "." in reading else None
        self.kana = normalize_kana(reading.replace(".", ""))
        self.count = 0
        self.m = 0
        self.f = 0
        self.decades: list[int] = []
        self.regions: list[int] = []
        self.themes = 0
        # whom Wikidata's item for a given name says it is for: 1 male, 0 female, 0.5 both, -1 not known
        self.item: float = -1
        self.fit: list[int] | None = None
        self.key: str | None = None
        self.fame: str | None = None
        self.romaji_key: str | None = None
        self.part: NamePart | None = None
        self.given_name: GivenName | None = None


class KanjiRow:
    __slots__ = ("kun", "meaning", "readings", "strokes")

    def __init__(self, meaning: str, strokes: int | None, readings: list[tuple[str, int]], kun: list[str]) -> None:
        self.meaning = meaning
        self.strokes = strokes
        self.readings = readings
        self.kun = kun


def _num(text: str) -> int:
    return int(text, 36) if text else 0


def _numbers(text: str, length: int) -> list[int]:
    out = [0] * length
    for i, value in enumerate(text.split(",")[:length]):
        if value:
            out[i] = int(value, 36)
    return out


def _bits(text: str) -> int:
    bits = 0
    for ch in text:
        bits |= 1 << int(ch, 36)
    return bits


def _lines(names: tuple[str, ...]) -> list[list[str]]:
    return [line.split("|") for name in names for line in table(name).split("\n") if line]


def surnames(names: tuple[str, ...]) -> list[Entry]:
    out = []
    for line in _lines(names):
        kanji, reading, count, regions, themes = (line + [""] * 5)[:5]
        entry = Entry("family", kanji, reading)
        entry.count = _num(count)
        entry.regions = _numbers(regions, 9)
        entry.themes = _bits(themes)
        out.append(entry)
    return out


def givens(names: tuple[str, ...]) -> list[Entry]:
    out = []
    items = {"m": 1, "f": 0, "u": 0.5}
    for line in _lines(names):
        kanji, reading, m, f, decades, themes, sex = (line + [""] * 7)[:7]
        entry = Entry("given", kanji, reading)
        entry.m = _num(m)
        entry.f = _num(f)
        entry.decades = _numbers(decades, 17)
        entry.count = sum(entry.decades)
        entry.themes = _bits(themes)
        entry.item = items.get(sex, -1)
        out.append(entry)
    return out


def kanji_rows(names: tuple[str, ...]) -> dict[str, KanjiRow]:
    rows = {}
    for line in _lines(names):
        ch, meaning, strokes, _mark, readings, kun = (line + [""] * 6)[:6]
        pairs = [pair.split(":") for pair in readings.split(" ") if pair]
        rows[ch] = KanjiRow(
            meaning,
            int(strokes) if strokes else None,
            [(pair[0], _num(pair[1] if len(pair) > 1 else "")) for pair in pairs],
            [word for word in kun.split(" ") if word],
        )
    return rows


_LETTERS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_"


def famous(names: tuple[str, ...]) -> set[int]:
    """The hashes of famous people's written names, back from their gaps."""
    found: set[int] = set()
    for name in names:
        last = gap = 0
        for ch in table(name):
            digit = _LETTERS.index(ch)
            gap = gap * 32 + (digit & 31)
            if digit < 32:
                last += gap
                found.add(last)
                gap = 0
    return found


@cache
def variant_of() -> dict[str, str]:
    chars = lists()["VARIANTS"]
    return {chars[i]: chars[i + 1] for i in range(0, len(chars) - 1, 2)}


_UNWRITTEN = re.compile(f"[{SPACE}・･.]")


def written_key(name: str) -> str:
    """A written full name as it is compared: no spaces or dots, old kanji forms as the new, half-width kana as full."""
    variants = variant_of()
    return "".join(variants.get(ch, ch) for ch in _UNWRITTEN.sub("", without_selectors(normalize_width(name))))


def famous_key(written: str) -> str:
    groups: dict[str, str] = lists()["famousGroups"]
    return re.sub(r"(.)々", r"\1\1", "".join(groups.get(ch, ch) for ch in written))


def name_hash(key: str) -> int:
    """The top 20 bits of FNV-1a over the UTF-16 code units."""
    h = 0x811C9DC5
    units = utf16_key(key)
    for i in range(0, len(units), 2):
        h = ((h ^ (units[i] << 8 | units[i + 1])) * 0x01000193) & 0xFFFFFFFF
    return h >> 12
