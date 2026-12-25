"""A provider for the Faker package (pip install "nanori[faker]").

>>> from faker import Faker
>>> from nanori.faker import NanoriProvider
>>> fake = Faker("ja_JP")
>>> fake.add_provider(NanoriProvider)
>>> fake.seed_instance(1)
>>> one = fake.nanori_profile()

The methods are prefixed with `nanori_`, so they never replace Faker's own. Seed Faker as usual
(fake.seed_instance) for the same people every run; give `today` for ages that do not move with the date.
"""

from __future__ import annotations

import datetime as dt
from typing import TYPE_CHECKING, TypedDict

from faker.providers import BaseProvider

from . import core, full
from ._types import Family, Person

if TYPE_CHECKING:
    from typing_extensions import Unpack

    from ._types import PeopleOptions, PersonOptions

__all__ = ["NanoriProfile", "NanoriProvider"]


class NanoriProfile(TypedDict):
    """One person with every part of the name matching."""

    name: str
    last_name: str
    first_name: str
    kana_name: str
    last_kana_name: str
    first_kana_name: str
    romanized_name: str
    sex: str
    """"M" or "F", as Faker's profile() writes it."""
    birthdate: dt.date
    age: int


class NanoriProvider(BaseProvider):
    """Japanese people from real names, with readings, gender and birth date that match."""

    def _seed(self) -> str:
        # taken from Faker's own source of numbers, so seed_instance() decides the person
        return str(self.generator.random.getrandbits(64))

    def nanori_person(self, *, every_name: bool = False, **options: Unpack[PersonOptions]) -> Person:
        """One person, as nanori.person() gives it. every_name=True draws from the full data."""
        if options.get("seed") is None:
            options["seed"] = self._seed()
        return (full if every_name else core).person(**options)

    def nanori_people(
        self, count: int = 10, *, every_name: bool = False, **options: Unpack[PeopleOptions]
    ) -> list[Person]:
        """Many people with no full name twice."""
        if options.get("seed") is None:
            options["seed"] = self._seed()
        return (full if every_name else core).people(count, **options)

    def nanori_family(self, children: int = 2, *, every_name: bool = False, **options: Unpack[PersonOptions]) -> Family:
        """Two parents and their children with one family name."""
        if options.get("seed") is None:
            options["seed"] = self._seed()
        return (full if every_name else core).family(children, **options)

    def nanori_profile(self, *, every_name: bool = False, **options: Unpack[PersonOptions]) -> NanoriProfile:
        """One person as a dict: kanji, katakana and romaji names that match, sex and birth date."""
        p = self.nanori_person(every_name=every_name, **options)
        return NanoriProfile(
            name=p.name.kanji,
            last_name=p.family.kanji,
            first_name=p.given.kanji,
            kana_name=p.name.katakana,
            last_kana_name=p.family.katakana,
            first_kana_name=p.given.katakana,
            romanized_name=f"{p.given.ascii} {p.family.ascii}",
            sex="M" if p.gender == "male" else "F",
            birthdate=p.birth_date,
            age=p.age,
        )
