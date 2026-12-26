"""Splitting a full name written with no space: Nanori and namedivider-python on the same names.

    python -m venv .venv && .venv/bin/pip install .. namedivider-python==0.4.2 && .venv/bin/python split.py

Two sets of 20,000 names, both put together from real family and given names with a fixed seed:

- "dictionary": family and given names drawn evenly from JMnedict, mostly rare ones. Neither Nanori's main data nor its
  counts come from it.
- "common": names drawn as often as people carry them, by Nanori's own generator. These are the names Nanori's data is
  built from, so this set favours Nanori.

A split is right when both parts are the ones the name was made from.
"""

from __future__ import annotations

import re
import time
from collections.abc import Callable

from namedivider import BasicNameDivider, GBDTNameDivider

import nanori
from nanori import jmnedict

HOW_MANY = 20_000
KANJI = re.compile("[一-鿿々]{1,3}")


def dictionary_names() -> list[tuple[str, str]]:
    families: list[str] = []
    givens: list[str] = []
    for kinds in jmnedict._rows().values():
        families += [n for n in kinds[0] if KANJI.fullmatch(n)]
        givens += [n for kind in kinds[1:] for n in kind if KANJI.fullmatch(n)]
    families, givens = sorted(set(families)), sorted(set(givens))
    random = nanori.create_random("split-comparison")
    return [(families[int(random() * len(families))], givens[int(random() * len(givens))]) for _ in range(HOW_MANY)]


def common_names() -> list[tuple[str, str]]:
    people = nanori.full.people(HOW_MANY, seed="split-comparison", today="2026-12-07", unique="written")
    return [(p.family.kanji, p.given.kanji) for p in people]


def nanori_split(api: nanori.Nanori) -> Callable[[str], tuple[str, str]]:
    def split(name: str) -> tuple[str, str]:
        found = api.split_name(name)
        return (found.family, found.given) if found else ("", "")

    return split


def namedivider_split(divider: object) -> Callable[[str], tuple[str, str]]:
    def split(name: str) -> tuple[str, str]:
        found = divider.divide_name(name)  # type: ignore[attr-defined]
        return found.family, found.given

    return split


def main() -> None:
    ways = {
        "nanori (common names)": nanori_split(nanori.core),
        "nanori.full (every name)": nanori_split(nanori.full),
        "namedivider BasicNameDivider": namedivider_split(BasicNameDivider()),
        "namedivider GBDTNameDivider": namedivider_split(GBDTNameDivider()),
    }
    sets = {"dictionary": dictionary_names(), "common": common_names()}
    print("| | dictionary | common | names a second |")
    print("|---|---:|---:|---:|")
    for label, split in ways.items():
        split("山田太郎")  # loads the data, so it is not timed
        nanori.full.split_name("山田太郎")
        right = {}
        start = time.perf_counter()
        for name, pairs in sets.items():
            right[name] = sum(split(family + given) == (family, given) for family, given in pairs) / len(pairs)
        rate = 2 * HOW_MANY / (time.perf_counter() - start)
        print(f"| {label} | {right['dictionary']:.1%} | {right['common']:.1%} | {rate:,.0f} |")


if __name__ == "__main__":
    main()
