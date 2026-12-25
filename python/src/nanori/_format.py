"""Writing a person's name out: order, script, honorifics, furigana as ruby HTML, and rows for CSV, JSON and SQL."""

from __future__ import annotations

import datetime as dt
import json
import re
from collections.abc import Sequence
from dataclasses import asdict
from typing import Literal, TypedDict

from ._data import check_choice, lists
from ._types import NamePart, Person

Script = Literal["kanji", "hiragana", "katakana", "half_width_katakana", "romaji", "ascii", "passport"]
Honorific = Literal["san", "sama", "kun", "chan", "sensei", "senpai", "dono"]

_SCRIPTS = ("kanji", "hiragana", "katakana", "half_width_katakana", "romaji", "ascii", "passport")
# as written in kanji, in hiragana and in romaji
_HONORIFICS = {
    "san": ("さん", "さん", "san"),
    "sama": ("様", "さま", "sama"),
    "kun": ("君", "くん", "kun"),
    "chan": ("ちゃん", "ちゃん", "chan"),
    "sensei": ("先生", "せんせい", "sensei"),
    "senpai": ("先輩", "せんぱい", "senpai"),
    "dono": ("殿", "どの", "dono"),
}


def _katakana(text: str) -> str:
    return "".join(chr(ord(c) + 0x60) if "ぁ" <= c <= "ゖ" else c for c in text)


def format_name(
    person: Person,
    *,
    script: Script = "kanji",
    order: Literal["japanese", "western"] | None = None,
    honorific: Honorific | None = None,
    part: Literal["full", "family", "given"] = "full",
    separator: str = " ",
) -> str:
    """A person's name as text, in the order, script and with the title asked for.

    The family name comes first by default, except in romaji and ascii.
    """
    if order is not None:
        check_choice("order", order, ("japanese", "western"))
    check_choice("part", part, ("full", "family", "given"))
    if script not in _SCRIPTS:
        raise ValueError(f'nanori: unknown script "{script}"; use {", ".join(_SCRIPTS)}')
    western = script in ("romaji", "ascii") if order is None else order != "japanese"
    family: str = getattr(person.family, script)
    given: str = getattr(person.given, script)
    if part == "family":
        text = family
    elif part == "given":
        text = given
    else:
        text = f"{given}{separator}{family}" if western else f"{family}{separator}{given}"
    if honorific is not None:
        if honorific not in _HONORIFICS:
            raise ValueError(f'nanori: unknown honorific "{honorific}"; use {", ".join(_HONORIFICS)}')
        kanji, hiragana, romaji = _HONORIFICS[honorific]
        if script in ("romaji", "ascii", "passport"):
            text = f"{text}-{romaji.upper() if script == 'passport' else romaji}"
        elif script == "kanji":
            text += kanji
        elif script == "hiragana":
            text += hiragana
        else:
            # katakana keeps a kanji title and turns its kana
            text += _katakana(kanji)
    return text


def _escape(text: str) -> str:
    return text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")


def _has_han(text: str) -> bool:
    return any(first <= ord(c) <= last for c in text for first, last in lists()["han"])


def ruby(name: NamePart | Person, *, kana: Literal["hiragana", "katakana"] = "hiragana", separator: str = " ") -> str:
    """A name with furigana as HTML ruby: each kanji over its own reading when the split is known.

    The result is escaped, to put inside a page.
    """
    check_choice("kana", kana, ("hiragana", "katakana"))
    if isinstance(name, Person):
        return ruby(name.family, kana=kana) + _escape(separator) + ruby(name.given, kana=kana)
    convert = _katakana if kana == "katakana" else str
    reading = convert(name.hiragana)
    base = _escape(name.kanji)
    if not reading.strip() or not _has_han(name.kanji):
        return base
    parts = [(p.char, None if p.reading is None else convert(p.reading)) for p in name.parts]
    if "".join(c for c, _ in parts) != name.kanji or any(not c or not (r or "").strip() for c, r in parts):
        return f"<ruby>{base}<rt>{_escape(reading)}</rt></ruby>"
    html = ""
    inside = False
    for char, share in parts:
        if _has_han(char):
            if not inside:
                html += "<ruby>"
            inside = True
            html += f"{_escape(char)}<rt>{_escape(share or '')}</rt>"
        else:
            if inside:
                html += "</ruby>"
            inside = False
            html += _escape(char)
    return f"{html}</ruby>" if inside else html


class PersonRow(TypedDict):
    """One flat row of a person. The `_kana` columns are katakana, as forms ask for フリガナ."""

    family_kanji: str
    given_kanji: str
    family_kana: str
    given_kana: str
    family_hiragana: str
    given_hiragana: str
    family_romaji: str
    given_romaji: str
    family_ascii: str
    given_ascii: str
    family_passport: str
    given_passport: str
    gender: str
    birth_date: dt.date
    age: int


COLUMNS: tuple[str, ...] = tuple(PersonRow.__annotations__)


def to_rows(people: Sequence[Person]) -> list[PersonRow]:
    """People as flat rows."""
    return [
        PersonRow(
            family_kanji=p.family.kanji,
            given_kanji=p.given.kanji,
            family_kana=p.family.katakana,
            given_kana=p.given.katakana,
            family_hiragana=p.family.hiragana,
            given_hiragana=p.given.hiragana,
            family_romaji=p.family.romaji,
            given_romaji=p.given.romaji,
            family_ascii=p.family.ascii,
            given_ascii=p.given.ascii,
            family_passport=p.family.passport,
            given_passport=p.given.passport,
            gender=p.gender,
            birth_date=p.birth_date,
            age=p.age,
        )
        for p in people
    ]


def _columns(columns: Sequence[str] | None) -> Sequence[str]:
    chosen = COLUMNS if columns is None else columns
    unknown = next((c for c in chosen if c not in COLUMNS), None)
    if unknown is not None:
        raise ValueError(f'nanori: unknown column "{unknown}"; use {", ".join(COLUMNS)}')
    return chosen


def _cell(value: object) -> str:
    text = str(value)
    return '"' + text.replace('"', '""') + '"' if re.search('[",\n\r]', text) else text


def to_csv(people: Sequence[Person], *, columns: Sequence[str] | None = None) -> str:
    """People as CSV: a header row and CRLF line ends, as spreadsheets expect."""
    chosen = _columns(columns)
    lines = [",".join(chosen)]
    lines += [",".join(_cell(row[c]) for c in chosen) for row in to_rows(people)]  # type: ignore[literal-required]
    return "\r\n".join(lines) + "\r\n"


def _whole_person(person: Person) -> dict[str, object]:
    out = {**asdict(person), "birth_year": person.birth_year}
    if person.region is None:
        del out["region"]
    return out


def to_json(people: Sequence[Person], *, full: bool = False, indent: int = 2) -> str:
    """People as JSON text: the flat rows, or the whole objects with full=True."""
    data: object = [_whole_person(p) for p in people] if full else to_rows(people)
    return json.dumps(
        data,
        ensure_ascii=False,
        indent=min(indent, 10) if indent > 0 else None,
        separators=None if indent > 0 else (",", ":"),
        default=dt.date.isoformat,
    )


def to_sql(people: Sequence[Person], *, table: str = "people", columns: Sequence[str] | None = None) -> str:
    """People as one SQL INSERT statement, or an empty string when there are none."""
    if not re.fullmatch(r"[A-Za-z_][A-Za-z0-9_.]*", table):
        raise ValueError(f'nanori: table must be a plain SQL name; got "{table}"')
    rows = to_rows(people)
    chosen = _columns(columns)
    if not rows:
        return ""
    if not chosen:
        raise ValueError("nanori: columns is empty; name at least one")

    def value(v: object) -> str:
        if isinstance(v, int):
            return str(v)
        return "'" + str(v).replace("'", "''") + "'"

    body = ",\n".join(
        "  (" + ", ".join(value(row[c]) for c in chosen) + ")"  # type: ignore[literal-required]
        for row in rows
    )
    return f"INSERT INTO {table} ({', '.join(chosen)}) VALUES\n{body};\n"
