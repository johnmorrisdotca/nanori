"""The command line: nanori --count 5 --gender female --seed x, or python -m nanori."""

from __future__ import annotations

import argparse
import json
import os
import sys
import unicodedata
from collections.abc import Sequence
from dataclasses import asdict
from typing import Any

from . import capitalize, core, full, to_csv, to_json, to_romaji, to_sql


def _width(text: str) -> int:
    return sum(2 if unicodedata.east_asian_width(c) in "WF" else 1 for c in text)


def _table(rows: list[list[str]]) -> str:
    widths = [max(_width(row[c]) for row in rows) for c in range(len(rows[0]))]
    return "\n".join(
        "  ".join(cell + " " * (widths[c] - _width(cell)) for c, cell in enumerate(row)).rstrip() for row in rows
    )


def _parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(
        prog="nanori",
        description="Realistic Japanese people from real names.",
        epilog="commands: ways <reading>, readings <written>, split <full name>, romaji <kana>, edge, stats. "
        "With no command, prints people.",
    )
    p.add_argument("command", nargs="?", choices=["ways", "readings", "split", "romaji", "edge", "stats"])
    p.add_argument("text", nargs="*")
    p.add_argument("--count", type=int, default=10, help="how many people (default 10)")
    p.add_argument("--gender", help="male, female, unisex or any")
    p.add_argument("--era", help="meiji, taisho, showa, heisei or reiwa")
    p.add_argument("--decade", type=int, help="born in that decade, such as 1980")
    p.add_argument("--rarity", help="common (default), mixed or rare")
    p.add_argument("--region", help="hokkaido, tohoku, kanto, chubu, kansai, chugoku, shikoku, kyushu or okinawa")
    p.add_argument("--seed", help="the same seed gives the same people")
    p.add_argument("--today", help="the day ages count to, yyyy-mm-dd (default today in Japan)")
    p.add_argument("--unique-written", action="store_true", help="never the same written name twice")
    p.add_argument("--allow-famous", action="store_true", help="allow full names of famous living people")
    p.add_argument("--format", choices=["table", "csv", "json", "sql"], default="table")
    p.add_argument("--full", action="store_true", help="use every name, not only the common ones")
    return p


def main(argv: Sequence[str] | None = None) -> int:
    args = _parser().parse_intermixed_args(argv)
    api = full if args.full else core
    text = " ".join(args.text)
    try:
        if args.command == "ways":
            found = [[s.kanji, s.hiragana, s.romaji, f"given ({s.gender})" if s.gender else "family", str(s.count)]
                     for s in api.ways_to_write(text)]  # fmt: skip
            out = _table([["kanji", "kana", "romaji", "kind", "people"], *found])
        elif args.command == "readings":
            found = [[s.hiragana, s.romaji, f"given ({s.gender})" if s.gender else "family", str(s.count)]
                     for s in api.readings_of(text)]  # fmt: skip
            out = _table([["kana", "romaji", "kind", "people"], *found])
        elif args.command == "split":
            split = api.split_name(text)
            out = json.dumps(split and asdict(split), ensure_ascii=False, indent=2)
        elif args.command == "romaji":
            out = (
                f"{capitalize(to_romaji(text))}  {capitalize(to_romaji(text, 'ascii'))}  {to_romaji(text, 'passport')}"
            )
        elif args.command == "edge":
            cases = [[e.case, e.name.kanji, e.name.hiragana, e.name.romaji] for e in api.edge_cases()]
            out = _table([["case", "name", "kana", "romaji"], *cases])
        elif args.command == "stats":
            out = json.dumps(asdict(api.stats()), ensure_ascii=False, indent=2)
        else:
            options: dict[str, Any] = {
                name: value
                for name in ("gender", "era", "decade", "rarity", "region", "seed", "today")
                if (value := getattr(args, name)) is not None
            }
            if args.unique_written:
                options["unique"] = "written"
            if args.allow_famous:
                options["avoid_famous"] = False
            people = api.people(args.count, **options)
            if args.format == "csv":
                out = to_csv(people)
            elif args.format == "json":
                out = to_json(people)
            elif args.format == "sql":
                out = to_sql(people)
            else:
                rows = [[p.name.kanji, p.name.katakana, p.name.romaji, p.gender, str(p.birth_date), str(p.age)]
                        for p in people]  # fmt: skip
                out = _table([["name", "furigana", "romaji", "gender", "born", "age"], *rows])
    except ValueError as error:
        print(error, file=sys.stderr)
        return 1
    # a Japanese name must come out whatever the console is set to
    try:
        sys.stdout.buffer.write((out if out.endswith("\n") else out + "\n").encode("utf-8"))
        sys.stdout.buffer.flush()
    except BrokenPipeError:
        # `nanori --count 5000 | head` closes the pipe early: the reader's choice, not a failure
        os.dup2(os.open(os.devnull, os.O_WRONLY), sys.stdout.fileno())
    return 0
