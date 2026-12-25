"""Kind tags for every name in the full set: family or given, how common, how it is written, where and when.

Each tag is worked out from what the sources record about that name with that reading; nothing is added to the data.
"""

from __future__ import annotations

import math
import re
from collections.abc import Sequence
from dataclasses import dataclass
from functools import cache

from . import full
from ._data import check_choice, lists
from ._entries import Entry, variant_of
from ._generator import REGIONS
from ._jsre import SPACE
from ._kana import is_kana, is_kanji_char, is_katakana, normalize_width
from ._types import GenderOption, NameKind, NamePart

__all__ = ["NameTag", "find_names", "name_tags", "name_tags_matching", "tags_of_name"]


@dataclass(frozen=True)
class NameTag:
    """One tag: its id, its name and reading, and the words a search may use for it."""

    id: str
    name_en: str
    name_ja: str
    reading: str
    words_en: tuple[str, ...]
    words_ja: tuple[str, ...]


@cache
def name_tags() -> tuple[NameTag, ...]:
    """Every tag, in English and Japanese."""
    return tuple(
        NameTag(
            t["id"], t["name"]["en"], t["name"]["ja"], t["reading"], tuple(t["words"]["en"]), tuple(t["words"]["ja"])
        )
        for t in lists()["tags"]
    )


# the decades (from 1860) each era mostly covers
_ERA_DECADES = (("meiji", 0, 4), ("taisho", 5, 6), ("showa", 7, 12), ("heisei", 13, 15))


@cache
def _national() -> list[float]:
    """The share of all bearers that each region holds."""
    surnames = full._surnames()
    totals = [sum(s.regions[i] for s in surnames) for i in range(len(REGIONS))]
    everyone = sum(totals)
    return [n / everyone for n in totals]


def _tag_entry(e: Entry) -> list[str]:
    kanji = [c for c in e.kanji if is_kanji_char(c)]
    tags = ["family-name" if e.kind == "family" else "given-name"]
    if e.count >= 25:
        tags.append("common")
    if e.count <= 2:
        tags.append("rare")
    if len(kanji) == 1 and len(e.kanji) == 1:
        tags.append("one-kanji")
    if len(kanji) > 1:
        tags.append("multiple-kanji")
    if is_katakana(e.kanji):
        tags.append("katakana")
    elif is_kana(e.kanji):
        tags.append("hiragana")
    on = [full.kanji_list(c) for c in kanji]
    if "jinmeiyo" in on:
        tags.append("jinmeiyo-kanji")
    if any(which != "joyo" for which in on):
        tags.append("uncommon-kanji")
    if any(c in variant_of() for c in e.kanji):
        tags.append("variant-form")
    if e.kind == "family":
        national = _national()
        placed = sum(e.regions)
        found = [
            region
            for i, region in enumerate(REGIONS)
            if e.regions[i] >= 3 and e.regions[i] / placed >= max(0.5, 2 * national[i])
        ]
        if found:
            tags += ["regional", *found]
    else:
        gender = full._gender_of(e)
        tags.append("male-name" if gender == "male" else "female-name" if gender == "female" else "unisex-name")
        people = lists()["DECADE_PEOPLE"]
        rate = [n / max(2000, people[d] if d < len(people) else 0) for d, n in enumerate(full._era_fit(e))]
        total: float = 0
        for r in rate:
            total += r

        def share(first: int, last: int) -> float:
            part: float = 0
            for r in rate[first : last + 1]:
                part += r
            return part / total if total else 0

        tags += [era for era, first, last in _ERA_DECADES if share(first, last) >= 0.4]
        if share(0, 6) >= 0.5:
            tags.append("historical")
        if share(13, 16) >= 0.5:
            tags.append("modern")
    tags += full._named_part(e).themes
    return tags


@cache
def _tagged() -> dict[tuple[str, str, str], tuple[Entry, list[str]]]:
    return {(e.kind, e.kanji, e.kana): (e, _tag_entry(e)) for e in full._surnames() + full._givens()}


def tags_of_name(name: NamePart) -> list[str]:
    """The tags of one name: this kind, written this way, with this reading. Empty for a name the full set lacks."""
    found = _tagged().get((name.kind, name.kanji, name.hiragana))
    return list(found[1]) if found else []


@cache
def _words() -> list[tuple[re.Pattern[str], str]]:
    words = [
        (word.lower(), tag.id)
        for tag in name_tags()
        for word in (tag.id, tag.name_en, tag.name_ja, tag.reading, *tag.words_en, *tag.words_ja)
    ]
    # longest first, so that "uncommon kanji" is read before "common"
    words.sort(key=lambda pair: -len(pair[0]))
    return [
        (re.compile(f"(?<![a-z]){word}(?![a-z])" if re.fullmatch("[ -~]+", word) else f"{word}の?"), tag)
        for word, tag in words
    ]


_FILLER = frozenset(["name", "names", "with", "a", "an", "the", "of", "from", "in", "for", "born", "kanji"]) | {
    "の",
    "名前",
    "なまえ",
}


def _read(query: str) -> tuple[list[str], str]:
    phrase = normalize_width(query).lower()
    tags: dict[str, None] = {}
    for pattern, tag in _words():
        phrase, found = pattern.subn(" ", phrase)
        if found:
            tags[tag] = None
    return list(tags), " ".join(w for w in re.split(f"[{SPACE}]+", phrase) if w and w not in _FILLER)


def name_tags_matching(query: str) -> list[str]:
    """The tags a phrase names, in English or Japanese ("Okinawan surnames", "平成の名前")."""
    return _read(query)[0]


def find_names(
    query: str,
    *,
    kind: NameKind | None = None,
    gender: GenderOption | None = None,
    tags: Sequence[str] = (),
    limit: float = 100,
) -> list[NamePart]:
    """Names by kind and by text, most common first, from the full set. Every tag the phrase names must hold."""
    if kind is not None:
        check_choice("kind", kind, ("family", "given"))
    if gender is not None:
        check_choice("gender", gender, ("male", "female", "unisex", "any"))
    named, rest = _read(query)
    wanted = [*named, *tags]
    if not wanted:
        return full.search(query, kind=kind, gender=gender, limit=limit)
    if limit != math.inf and not isinstance(limit, int):
        raise TypeError(f"nanori: limit must be an int or math.inf; got {limit!r}")
    if limit < 0:
        raise ValueError(f"nanori: limit must be a whole number, 0 or more; got {limit}")
    cut = None if limit == math.inf else int(limit)

    def holds(has: list[str]) -> bool:
        return all(tag in has for tag in wanted)

    if rest:
        found = full.search(rest, kind=kind, gender=gender, limit=math.inf)
        return [name for name in found if holds(tags_of_name(name))][:cut]
    hits = [
        entry
        for entry, has in _tagged().values()
        if holds(has)
        and (not kind or entry.kind == kind)
        and (not gender or gender == "any" or entry.kind == "family" or full._gender_of(entry) == gender)
    ]
    hits.sort(key=lambda e: -e.count)
    return [full._named_part(e) for e in hits[:cut]]
