"""What is Python's own: types, dates, iterators, errors, the command line and what is loaded when."""

from __future__ import annotations

import datetime as dt
import itertools
import json
import subprocess
import sys
from dataclasses import FrozenInstanceError

import pytest

import nanori


def test_the_same_people_as_javascript_for_a_seed() -> None:
    person = nanori.person(seed="demo", today="2026-12-07")
    assert (person.name.kanji, person.name.katakana, person.birth_year) == ("永野 貴子", "ナガノ タカコ", 1974)


def test_dates_go_in_and_come_out() -> None:
    today = dt.date(2026, 12, 7)
    person = nanori.person(seed="a", today=today, era="showa")
    assert isinstance(person.birth_date, dt.date)
    assert nanori.ERAS["showa"].start <= person.birth_date <= dt.date(1989, 1, 7)
    assert person == nanori.person(seed="a", today="2026-12-07", era="showa")


def test_an_aware_datetime_is_read_as_the_day_in_japan() -> None:
    late = dt.datetime(2026, 12, 6, 20, 0, tzinfo=dt.timezone.utc)
    assert nanori.person(seed="a", today=late) == nanori.person(seed="a", today="2026-12-07")


def test_results_are_frozen_and_hashable() -> None:
    person = nanori.person(seed="a", today="2026-12-07")
    with pytest.raises(FrozenInstanceError):
        person.age = 1  # type: ignore[misc]
    assert len({person, person}) == 1


def test_a_long_list_comes_one_at_a_time() -> None:
    first = list(itertools.islice(nanori.iter_people(100_000, seed="x", today="2026-12-07"), 3))
    assert len(first) == 3


def test_a_stream_is_an_iterator() -> None:
    stream = nanori.person_stream(seed="s", today="2026-12-07")
    assert len(list(itertools.islice(stream, 4))) == 4
    assert stream.next(gender="female").gender == "female"


def test_two_runs_without_a_seed_differ() -> None:
    assert nanori.people(20) != nanori.people(20)


def test_an_option_nobody_has_is_a_type_error() -> None:
    with pytest.raises(TypeError):
        nanori.person(sed="a")  # type: ignore[call-arg]


@pytest.mark.parametrize("seed", [1.5, True, b"x"])
def test_a_seed_is_text_or_a_whole_number(seed: object) -> None:
    with pytest.raises(ValueError, match="seed"):
        nanori.person(seed=seed)  # type: ignore[arg-type]


def test_nothing_is_loaded_before_it_is_asked_for() -> None:
    code = (
        "import nanori, nanori.jmnedict\n"
        "from nanori._data import table, lists\n"
        "assert table.cache_info().currsize == 0 and lists.cache_info().currsize == 0\n"
        "nanori.to_romaji('さとう'); assert table.cache_info().currsize == 0\n"
        "nanori.person(seed='a'); assert table.cache_info().currsize == 4\n"
    )
    subprocess.run([sys.executable, "-c", code], check=True)


@pytest.mark.parametrize("options", [{"exclude": 5}, {"exclude": iter(["佐藤 誠"])}, {"era": ["showa"]}])
def test_a_wrong_value_is_a_value_error(options: dict[str, object]) -> None:
    with pytest.raises(ValueError, match="nanori:"):
        nanori.person(**options)  # type: ignore[arg-type]


def test_full_json_has_the_birth_year() -> None:
    person = nanori.person(seed="a", today="2026-12-07")
    (one,) = json.loads(nanori.to_json([person], full=True))
    assert one["birth_year"] == person.birth_year and "region" not in one


def test_the_command_line() -> None:
    run = subprocess.run(
        [sys.executable, "-m", "nanori", "--count", "3", "--seed", "demo", "--today", "2026-12-07", "--format", "csv"],
        check=True,
        capture_output=True,
    )
    lines = run.stdout.decode("utf-8").splitlines()
    assert lines[0].startswith("family_kanji,") and len(lines) == 4
    wrong = subprocess.run([sys.executable, "-m", "nanori", "--era", "x"], capture_output=True)
    assert wrong.returncode == 1 and b"unknown era" in wrong.stderr


def test_a_reader_that_stops_early_is_not_an_error() -> None:
    command = [sys.executable, "-m", "nanori", "--count", "5000", "--seed", "x"]
    with subprocess.Popen(command, stdout=subprocess.PIPE, stderr=subprocess.PIPE) as run:
        assert run.stdout and run.stderr
        run.stdout.readline()
        run.stdout.close()
        assert run.stderr.read() == b""
    assert run.returncode == 0
