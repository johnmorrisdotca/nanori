"""The provider for Faker. Skipped where Faker is not installed."""

from __future__ import annotations

import pytest

faker = pytest.importorskip("faker")

from nanori import full  # noqa: E402
from nanori.faker import NanoriProvider  # noqa: E402


def make(seed: int) -> faker.Faker:
    fake = faker.Faker("ja_JP")
    fake.add_provider(NanoriProvider)
    fake.seed_instance(seed)
    return fake


def test_a_seed_gives_the_same_people_again() -> None:
    first, again = make(7), make(7)
    assert [first.nanori_profile(today="2026-12-07") for _ in range(5)] == [
        again.nanori_profile(today="2026-12-07") for _ in range(5)
    ]
    assert make(8).nanori_profile(today="2026-12-07") != make(7).nanori_profile(today="2026-12-07")


def test_the_parts_of_a_profile_match() -> None:
    fake = make(1)
    for _ in range(50):
        one = fake.nanori_profile(gender="female", today="2026-12-07")
        assert one["sex"] == "F"
        assert one["name"] == f"{one['last_name']} {one['first_name']}"
        for written, kana in ((one["last_name"], one["last_kana_name"]), (one["first_name"], one["first_kana_name"])):
            assert full.check_reading(written, kana).verdict == "known"


def test_fakers_own_methods_are_left_alone() -> None:
    plain = faker.Faker("ja_JP")
    plain.seed_instance(3)
    fake = faker.Faker("ja_JP")
    fake.add_provider(NanoriProvider)
    fake.seed_instance(3)
    assert plain.name() == fake.name()


def test_people_and_a_family() -> None:
    fake = make(2)
    assert len(fake.nanori_people(4, every_name=True)) == 4
    home = fake.nanori_family(3)
    assert {p.family.kanji for p in (*home.parents, *home.children)} == {home.family.kanji}


def test_a_seed_of_none_is_still_fakers() -> None:
    assert make(7).nanori_person(seed=None, today="2026-12-07") == make(7).nanori_person(today="2026-12-07")
