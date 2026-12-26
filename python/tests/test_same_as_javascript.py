"""Every case written from the TypeScript version must be answered exactly the same here.

Write the cases first, from the repository root: node python/scripts/generate-cases.ts
"""

from __future__ import annotations

import gzip
import json
from collections.abc import Callable, Iterator
from dataclasses import fields, is_dataclass
from datetime import date
from pathlib import Path
from typing import Any

import pytest

import nanori
from nanori import fixtures, jmnedict, tags

CASES = Path(__file__).parent / "cases"

if not CASES.is_dir():
    pytest.skip("no cases: run node python/scripts/generate-cases.ts from the repository root", allow_module_level=True)


def camel(name: str) -> str:
    first, *rest = name.split("_")
    return first + "".join(word.title() for word in rest)


# fields the JavaScript objects leave out when they have nothing to say
ABSENT = {
    "Person": {"region"},
    "Spelling": {"gender"},
    "SplitResult": {"family_reading", "given_reading", "reading"},
    "SplitCandidate": {"family_reading", "given_reading", "reading"},
}


def shape(value: Any) -> Any:
    """A result as the JavaScript package writes it as JSON."""
    if is_dataclass(value) and not isinstance(value, type):
        kind = type(value).__name__
        out = {
            camel(f.name): shape(getattr(value, f.name))
            for f in fields(value)
            if not (f.name in ABSENT.get(kind, ()) and getattr(value, f.name) is None)
        }
        if kind == "Person":
            out["birthYear"] = value.birth_year
        if kind == "NameTag":
            out = {
                "id": value.id,
                "name": {"en": value.name_en, "ja": value.name_ja},
                "reading": value.reading,
                "words": {"en": list(value.words_en), "ja": list(value.words_ja)},
            }
        return out
    if isinstance(value, (list, tuple)):
        return [shape(v) for v in value]
    if isinstance(value, dict):
        return {k: shape(v) for k, v in value.items()}
    if isinstance(value, date):
        return value.isoformat()
    return value


def options(given: dict[str, Any]) -> dict[str, Any]:
    out: dict[str, Any] = {}
    for key, value in given.items():
        name = "".join(f"_{c.lower()}" if c.isupper() else c for c in key)
        if name == "born":
            value = (value["from"], value["to"])
        if name == "script" and value == "halfWidthKatakana":
            value = "half_width_katakana"
        out[name] = value
    return out


# A message names the argument as the language writes it.
PYTHON_NAMES = {
    "born.from must not be after born.to": "born's first year must not be after its last",
    "femaleShare": "female_share",
    "datasetVersion": "dataset_version",
    "avoidFamous: false": "avoid_famous=False",
    "unique: false": "unique=False",
}


def with_options(function: Callable[..., Any]) -> Callable[..., Any]:
    return lambda o: function(**options(o))


def then_options(function: Callable[..., Any]) -> Callable[..., Any]:
    return lambda first, o: function(first, **options(o))


def stream(o: dict[str, Any]) -> list[Any]:
    people = nanori.person_stream(**options(o))
    return [next(people), people.next(gender="female"), next(people)]


def people(o: dict[str, Any]) -> list[Any]:
    return nanori.people(**options(o))


def writer(function: Callable[..., str]) -> Callable[..., str]:
    return lambda o: function(nanori.people(**options(o)))


def person_then(function: Callable[..., str]) -> Callable[..., str]:
    return lambda o, f: function(nanori.person(**options(o)), **options(f))


def seeded(seed: str | int) -> list[float]:
    numbers = nanori.create_random(seed)
    return [numbers() for _ in range(20)]


def name_of(row: dict[str, str]) -> Any:
    found = [s for s in (nanori.full._named(row["kanji"], row["kind"])) if s.kana == row["hiragana"]]
    return tags.tags_of_name(nanori.full._named_part(found[-1])) if found else []


def whole(api: nanori.Nanori) -> Callable[[str], Any]:
    return lambda name: api.stats() if name == "stats" else api.edge_cases()


FUNCTIONS: dict[str, Callable[..., Any]] = {
    "create_random": seeded,
    "person": with_options(nanori.person),
    "person_full": with_options(nanori.full.person),
    "people": people,
    "person_stream": stream,
    "family": with_options(nanori.family),
    "surname": with_options(nanori.surname),
    "given_name": with_options(nanori.given_name),
    "surnames": with_options(nanori.surnames),
    "given_names": with_options(nanori.given_names),
    "ways_to_write": nanori.ways_to_write,
    "ways_to_write_full": then_options(nanori.full.ways_to_write),
    "readings_of": nanori.readings_of,
    "readings_of_full": nanori.full.readings_of,
    "search": then_options(nanori.search),
    "kanji_info": nanori.kanji_info,
    "kanji_info_full": nanori.full.kanji_info,
    "kanji_list": nanori.kanji_list,
    "split_name": nanori.split_name,
    "split_name_candidates": nanori.split_name_candidates,
    "check_reading": nanori.check_reading,
    "check_given_name": nanori.check_given_name,
    "to_standard_forms": nanori.to_standard_forms,
    "same_name": nanori.same_name,
    "to_hiragana": nanori.to_hiragana,
    "to_katakana": nanori.to_katakana,
    "to_half_width_katakana": nanori.to_half_width_katakana,
    "normalize_width": nanori.normalize_width,
    "normalize_kana": nanori.normalize_kana,
    "is_hiragana": nanori.is_hiragana,
    "is_katakana": nanori.is_katakana,
    "is_kana": nanori.is_kana,
    "is_kanji_char": nanori.is_kanji_char,
    "expand_repeats": nanori.expand_repeats,
    "gojuon_key": nanori.gojuon_key,
    "compare_readings": nanori.compare_readings,
    "sort_by_reading": lambda items: nanori.sort_by_reading(items, str),
    "to_romaji": nanori.to_romaji,
    "from_romaji": nanori.from_romaji,
    "romaji_key": nanori.romaji_key,
    "capitalize": nanori.capitalize,
    "format_name": person_then(nanori.format_name),
    "ruby": person_then(nanori.ruby),
    "to_csv": writer(nanori.to_csv),
    "to_sql": writer(nanori.to_sql),
    "to_json": writer(nanori.to_json),
    "tags_of_name": name_of,
    "name_tags_matching": tags.name_tags_matching,
    "find_names": then_options(tags.find_names),
    "dictionary_ways_to_write": jmnedict.dictionary_ways_to_write,
    "dictionary_readings": jmnedict.dictionary_readings,
    "is_dictionary_name": jmnedict.is_dictionary_name,
    "whole": whole(nanori.core),
    "whole_full": whole(nanori.full),
    "form_fixtures": fixtures.form_fixtures,
    "dictionary_stats": jmnedict.dictionary_stats,
}


def cases(name: str) -> Iterator[dict[str, Any]]:
    with gzip.open(CASES / f"{name}.jsonl.gz", "rt", encoding="utf-8") as lines:
        # split on "\n" only: a case holds the other line breaks as they are
        for line in lines.read().split("\n"):
            if line:
                yield json.loads(line)


def same(mine: Any, theirs: Any) -> bool:
    if isinstance(theirs, float) or isinstance(mine, float):
        # numbers must be equal to the last bit
        return isinstance(mine, (int, float)) and isinstance(theirs, (int, float)) and mine == theirs
    if isinstance(theirs, dict):
        if not isinstance(mine, dict) or mine.keys() != theirs.keys():
            return False
        return all(same(mine[k], v) for k, v in theirs.items())
    if isinstance(theirs, list):
        return isinstance(mine, list) and len(mine) == len(theirs) and all(map(same, mine, theirs))
    return type(mine) is type(theirs) and mine == theirs


def test_every_function_has_its_cases() -> None:
    assert sorted(p.name.removesuffix(".jsonl.gz") for p in CASES.glob("*.gz")) == sorted(FUNCTIONS)


@pytest.mark.parametrize("name", list(FUNCTIONS))
def test_same_answers(name: str) -> None:
    function = FUNCTIONS[name]
    wrong = []
    for case in cases(name):
        try:
            mine: Any = {"r": shape(function(*case["a"]))}
        except ValueError as error:
            mine = {"e": str(error)}
        theirs = {k: v for k, v in case.items() if k != "a"}
        for javascript, python in PYTHON_NAMES.items():
            if "e" in theirs:
                theirs["e"] = theirs["e"].replace(javascript, python)
        if not same(mine, theirs):
            wrong.append((case["a"], theirs, mine))
    assert not wrong, f"{len(wrong)} differ; the first: {json.dumps(wrong[0], ensure_ascii=False, default=repr)[:1500]}"
