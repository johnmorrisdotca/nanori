"""The generator over one set of data (the common names, or every name)."""

from __future__ import annotations

import math
from collections.abc import Callable, Collection, Iterable, Iterator, Mapping, Sequence
from itertools import accumulate
from typing import Any, NamedTuple, NoReturn

from ._data import lists
from ._dates import ERAS, civil, date_of, day_of, today_in_japan
from ._entries import Entry, famous_key, name_hash, written_key
from ._kana import is_kana, to_half_width_katakana, to_hiragana, to_katakana
from ._lookups import Lookups
from ._names import check_given_characters
from ._random import Random, create_random, pick_weighted
from ._romaji import capitalize, to_romaji
from ._selectors import without_selectors
from ._types import (
    Family,
    FullName,
    Gender,
    GivenGender,
    GivenName,
    GivenNameCheck,
    KanjiList,
    KanjiPart,
    NamePart,
    PeopleOptions,
    Person,
    PersonOptions,
    Theme,
    Unpack,
)

REGIONS = ("hokkaido", "tohoku", "kanto", "chubu", "kansai", "chugoku", "shikoku", "kyushu", "okinawa")
_RARITIES = ("common", "mixed", "rare")
_GENDERS = ("male", "female", "unisex", "any")
_OPTIONS = frozenset(
    (
        "seed", "rarity", "length", "themes", "gender", "era", "decade", "born", "region", "today", "dataset_version",
        "widen", "avoid_famous", "exclude",
    )
)  # fmt: skip
_DEFAULT_BORN = (1950, 2007)
_DECADES = 17

Options = Mapping[str, Any]


def _fail(message: str) -> NoReturn:
    raise ValueError(f"nanori: {message}")


def _wrong_type(message: str) -> NoReturn:
    raise TypeError(f"nanori: {message}")


def _whole(value: object) -> bool:
    return isinstance(value, int) and not isinstance(value, bool)


def _round(value: float) -> int:
    """Halves go up, as Math.round takes them. Python's round() takes them to the even number."""
    low = math.floor(value)
    return low + (value - low >= 0.5)


def _total(values: Iterable[float]) -> float:
    # added one by one: since Python 3.12 sum() of floats rounds differently from JavaScript
    total: float = 0
    for value in values:
        total += value
    return total


class _Span(NamedTuple):
    from_day: int
    to_day: int
    from_year: int
    to_year: int


class _Pool(NamedTuple):
    entries: list[Entry]
    cumulative: list[float]


class PersonStream:
    """A seeded stream of people. Iterate over it, or call next() with options for one person."""

    def __init__(self, make: Callable[[Options], Person]) -> None:
        self._make = make

    def next(self, **over: Unpack[PersonOptions]) -> Person:
        return self._make(over)

    def __next__(self) -> Person:
        return self._make({})

    def __iter__(self) -> Iterator[Person]:
        return self


class Nanori(Lookups):
    """The whole package over one data set: `nanori.person` uses the common names, `nanori.full.person` every name."""

    def __init__(
        self, surnames: tuple[str, ...], given: tuple[str, ...], kanji: tuple[str, ...], famous: tuple[str, ...]
    ) -> None:
        super().__init__(surnames, given, kanji, famous)
        self._pools: dict[tuple[object, ...], _Pool] = {}

    # ---------- the official lists ----------
    def kanji_list(self, char: str) -> KanjiList:
        """Which list a kanji is on: "joyo" (常用漢字), "jinmeiyo" (人名用漢字) or "other". Kana count as "joyo"."""
        ch = without_selectors(char)
        if len(ch) != 1:
            return "other"
        if is_kana(ch) or ch in "々ーゝゞヽヾ":
            return "joyo"
        if ch in lists()["JOYO"]:
            return "joyo"
        if ch in lists()["JINMEIYO"]:
            return "jinmeiyo"
        return "other"

    def check_given_name(self, text: str) -> GivenNameCheck:
        """Checks a given name's characters against the law on names: jōyō and jinmeiyō kanji, kana, ー and 々.

        Family names are not limited this way.
        """
        return check_given_characters(text, self.kanji_list)

    # ---------- turning entries into names ----------
    def _fields(self, entry: Entry) -> dict[str, Any]:
        pieces = entry.pieces or [entry.kana]
        rows = self._kanji()
        parts = []
        for i, char in enumerate(entry.kanji):
            row = rows.get(char)
            if is_kana(char):
                reading: str | None = to_hiragana(char)
            elif entry.pieces:
                reading = entry.pieces[i] if i < len(entry.pieces) else None
            else:
                reading = entry.kana if len(entry.kanji) == 1 else None
            meaning = row.meaning if row else ""
            parts.append(KanjiPart(char, reading, meaning, row.strokes if row else None, self.kanji_list(char)))
        themes: tuple[Theme, ...] = tuple(t for i, t in enumerate(lists()["THEME_KEYS"]) if entry.themes & (1 << i))
        return {
            "kind": entry.kind,
            "kanji": entry.kanji,
            "hiragana": entry.kana,
            "katakana": to_katakana(entry.kana),
            "half_width_katakana": to_half_width_katakana(entry.kana),
            "romaji": capitalize(to_romaji(pieces)),
            "ascii": capitalize(to_romaji(pieces, "ascii")),
            "passport": to_romaji(pieces, "passport"),
            "parts": tuple(parts),
            "themes": themes,
            "count": entry.count,
        }

    def _name_part(self, entry: Entry) -> NamePart:
        if entry.part is None:
            entry.part = NamePart(**self._fields(entry))
        return entry.part

    def _male_share(self, entry: Entry) -> float:
        k = 0 if entry.item < 0 else 1
        n = entry.m + entry.f + k
        return (entry.m + k * max(0, entry.item)) / n if n else 0.5

    def _gender_of(self, entry: Entry) -> GivenGender:
        share = self._male_share(entry)
        return "male" if share >= 0.8 else "female" if share <= 0.2 else "unisex"

    def _given_name(self, entry: Entry) -> GivenName:
        if entry.given_name is None:
            fields: dict[str, Any] = {**self._fields(entry), "kind": "given"}
            share = _round(self._male_share(entry) * 1000) / 1000
            entry.given_name = GivenName(**fields, gender=self._gender_of(entry), male_share=share)
        return entry.given_name

    def _named_part(self, entry: Entry) -> NamePart:
        return self._given_name(entry) if entry.kind == "given" else self._name_part(entry)

    # ---------- options ----------
    def _span(self, o: Options, today: int) -> _Span:
        if (era := o.get("era")) is not None:
            if era not in tuple(ERAS):
                _fail(f'unknown era "{era}"; use meiji, taisho, showa, heisei or reiwa')
            start, end = ERAS[era].start, ERAS[era].end
            from_day = day_of(start.year, start.month, start.day)
            to_day = today if end is None else day_of(end.year, end.month, end.day)
        elif (decade := o.get("decade")) is not None:
            if not _whole(decade):
                _wrong_type(f"decade must be an int; got {decade!r}")
            if decade % 10:
                _fail(f"decade must be a year ending in 0, such as 1950; got {decade}")
            from_day, to_day = day_of(decade, 1, 1), day_of(decade + 9, 12, 31)
        elif (born := o.get("born")) is not None:
            if not (isinstance(born, (tuple, list)) and len(born) == 2 and _whole(born[0]) and _whole(born[1])):
                _wrong_type(f"born must be two whole years, (first, last); got {born!r}")
            if born[0] > born[1]:
                _fail("born's first year must not be after its last")
            # the earliest year a JavaScript date holds; far past it, counting the decades takes all the memory
            if born[0] < -271821:
                _fail(f"born must not start before the year -271821; got {born[0]}")
            from_day, to_day = day_of(born[0], 1, 1), day_of(born[1], 12, 31)
        else:
            from_day, to_day = day_of(_DEFAULT_BORN[0], 1, 1), day_of(_DEFAULT_BORN[1], 12, 31)
        to_day = min(to_day, today)
        if from_day > to_day:
            y, m, d = civil(today)
            _fail(f"no birth date is possible: the years asked for start after today ({y}-{m:02d}-{d:02d})")
        return _Span(from_day, to_day, civil(from_day)[0], civil(to_day)[0])

    def _check(self, o: Options, extra: tuple[str, ...] = ()) -> None:
        """Every option is checked before any pool is looked up, so a wrong value fails the same way every time."""
        for key in o:
            if key not in _OPTIONS and key not in extra:
                raise TypeError(f"nanori: unknown option {key!r}")
        for name in ("dataset_version", "era", "rarity", "region", "gender"):
            if (text := o.get(name)) is not None and not isinstance(text, str):
                _wrong_type(f"{name} must be a str; got {text!r}")
        version = o.get("dataset_version")
        if version is not None and version != lists()["DATASET_VERSION"]:
            _fail(f"expected dataset_version {lists()['DATASET_VERSION']}; got {version}")
        if (length := o.get("length")) is not None:
            if not _whole(length):
                _wrong_type(f"length must be an int; got {length!r}")
            if not 1 <= length <= 5:
                _fail(f"length must be 1 to 5; got {length}")
        if (themes := o.get("themes")) is not None:
            if isinstance(themes, str) or not isinstance(themes, Sequence):
                _wrong_type(f"themes must be a list or tuple of themes; got {themes!r}")
            keys = lists()["THEME_KEYS"]
            for theme in themes:
                if not isinstance(theme, str):
                    _wrong_type(f"themes must hold str; got {theme!r}")
                if theme not in keys:
                    _fail(f'unknown theme "{theme}"; the themes are {", ".join(keys)}')
        if (rarity := o.get("rarity")) is not None and rarity not in _RARITIES:
            _fail(f'rarity must be common, mixed or rare; got "{rarity}"')
        if (region := o.get("region")) is not None and region not in REGIONS:
            _fail(f'unknown region "{region}"; use {", ".join(REGIONS)}')
        if (gender := o.get("gender")) is not None and gender not in _GENDERS:
            _fail(f'gender must be male, female, unisex or any; got "{gender}"')
        for name in ("widen", "avoid_famous"):
            if name in o and not isinstance(o[name], bool):
                _wrong_type(f"{name} must be True or False; got {o[name]!r}")
        exclude = o.get("exclude")
        if exclude is not None and (
            isinstance(exclude, str)
            or not isinstance(exclude, Collection)
            or not all(isinstance(n, str) for n in exclude)
        ):
            _wrong_type(f"exclude must be a list of names; got {exclude!r}")
        unique = o.get("unique", True)
        if not isinstance(unique, (bool, str)):
            _wrong_type(f'unique must be True, False or "written"; got {unique!r}')
        if isinstance(unique, str) and unique != "written":
            _fail(f'unique must be True, False or "written"; got "{unique}"')
        self._span(o, today_in_japan(o.get("today")))

    # ---------- pools ----------
    @staticmethod
    def _decade_index(year: int) -> int:
        first: int = lists()["FIRST_DECADE"]
        return max(0, min(_DECADES - 1, (year - first) // 10))

    @staticmethod
    def _rates(entry: Entry) -> list[float]:
        people = lists()["DECADE_PEOPLE"]
        return [n / max(2000, people[d] if d < len(people) else 0) for d, n in enumerate(entry.decades)]

    def _era_fit(self, entry: Entry) -> list[int]:
        """A name's bearers by decade, only where it belongs: a stray bearer does not make it a name of then."""
        if entry.fit is None:
            rate = self._rates(entry)
            total = _total(rate)

            def near(values: Sequence[float], d: int) -> float:
                before = values[d - 1] if d > 0 else 0
                after = values[d + 1] if d + 1 < len(values) else 0
                return before + values[d] + after

            entry.fit = [
                n if near(entry.decades, d) >= 2 and near(rate, d) >= 0.15 * total else 0
                for d, n in enumerate(entry.decades)
            ]
        return entry.fit

    def _typicality(self, entry: Entry, first: int, last: int) -> float:
        inside: float = 0
        everything: float = 0
        low, high = self._decade_index(first), self._decade_index(last)
        for d, rate in enumerate(self._rates(entry)):
            everything += rate
            if low <= d <= high:
                inside += rate
        return inside / everything if everything else 0

    def _filter(self, entries: list[Entry], o: Options) -> list[Entry]:
        keys = lists()["THEME_KEYS"]
        wanted = 0
        for theme in o.get("themes") or ():
            wanted |= 1 << keys.index(theme)
        length = o.get("length")
        return [e for e in entries if (length is None or len(e.kanji) == length) and (not wanted or e.themes & wanted)]

    @staticmethod
    def _rarity_weights(weights: list[float], rarity: str) -> list[float]:
        if rarity == "common":
            return weights
        if rarity == "mixed":
            return [math.sqrt(w) for w in weights]
        ordered = sorted((w for w in weights if w > 0), reverse=True)
        # the names past the ones that cover the first 60% of people
        total = _total(ordered)
        run: float = 0
        cut = ordered[0] if ordered else 0
        for w in ordered:
            run += w
            cut = w
            if run >= total * 0.6:
                break
        return [1 if 0 < w < cut else 0 for w in weights]

    def _pool(
        self,
        key: tuple[object, ...],
        source: Callable[[], list[Entry]],
        weight_of: Callable[[Entry], float],
        rarity: str,
    ) -> _Pool:
        pool = self._pools.get(key)
        if pool is None:
            entries = source()
            weights = [weight_of(e) for e in entries]
            kept = [e for e, w in zip(entries, weights, strict=True) if w > 0]
            weights = self._rarity_weights([w for w in weights if w > 0], rarity)
            final = [e for e, w in zip(kept, weights, strict=True) if w > 0]
            pool = self._pools[key] = _Pool(final, list(accumulate(w for w in weights if w > 0)))
        return pool

    def _surname_pool(self, o: Options) -> _Pool:
        region = o.get("region")
        r = -1 if region is None else REGIONS.index(region)
        rarity = o.get("rarity") or "common"
        key = ("s", r, rarity, o.get("length"), tuple(o.get("themes") or ()))
        return self._pool(
            key, lambda: self._filter(self._surnames(), o), lambda e: e.count if r < 0 else e.regions[r], rarity
        )

    def _for_family(self, o: Options) -> Options:
        """In a full name, a theme only a given name can have asks nothing of the family name."""
        given_only = lists()["GIVEN_ONLY_THEMES"]
        themes = o.get("themes")
        return {**o, "themes": None if themes is None else [t for t in themes if t not in given_only]}

    def _given_pool(self, o: Options, gender: str, years: _Span) -> _Pool:
        widest = 0 if o.get("widen") is False else 60
        first_decade = lists()["FIRST_DECADE"]
        people = lists()["DECADE_PEOPLE"]
        rarity = o.get("rarity") or "common"
        # widen the years until there are names: few notable people were born after 2010
        for widen in range(0, widest + 1, 10):
            last = widen + 10 > widest
            low = max(first_decade, years.from_year - widen)
            high = min(first_decade + _DECADES * 10 - 1, years.to_year + widen)
            key = ("g", gender, low, high, widen > 0, rarity, o.get("length"), tuple(o.get("themes") or ()))

            def weight(e: Entry, low: int = low, high: int = high, widen: int = widen) -> float:
                fit = self._era_fit(e)
                base: float = sum(fit[self._decade_index(low) : self._decade_index(high) + 1])
                if widen:
                    base *= self._typicality(e, low, high)
                share = self._male_share(e)
                if gender == "male":
                    return base * share if share > 0.5 else 0
                if gender == "female":
                    return base * (1 - share) if share < 0.5 else 0
                if gender == "unisex":
                    return base if 0.2 < share < 0.8 else 0
                return base

            pool = self._pool(key, lambda: self._filter(self._givens(), o), weight, rarity)
            # stop once the years hold enough people to give a fair spread of names, or when asked not to widen
            born = sum(
                people[d] for d in range(self._decade_index(low), self._decade_index(high) + 1) if d < len(people)
            )
            if pool.entries and (born >= 2000 or last):
                return pool
        if o.get("widen") is False:
            _fail(
                "no given name has bearers born in these years; leave widen on to take names from the nearest decades"
            )
        _fail("no given name fits these options")

    @staticmethod
    def _pick(pool: _Pool, random: Random) -> Entry:
        if not pool.entries:
            _fail("no name fits these options")
        return pool.entries[pick_weighted(pool.cumulative, random)]

    # ---------- people ----------
    def _birth(self, entry: Entry, years: _Span, random: Random) -> int:
        """The decade by the name's bearers born in it and its days in the span, then a day in both, evenly."""
        fit = self._era_fit(entry)
        days: list[int] = []
        starts: list[int] = []
        decades: list[int] = []
        for decade in range(years.from_year // 10 * 10, years.to_year + 1, 10):
            a = max(years.from_day, day_of(decade, 1, 1))
            b = min(years.to_day, day_of(decade + 9, 12, 31))
            starts.append(a)
            days.append(b - a + 1)
            decades.append(self._decade_index(decade))
        weights = [fit[decades[i]] * n for i, n in enumerate(days)]
        if not any(weights):
            weights = days
        i = pick_weighted(list(accumulate(weights)), random)
        return starts[i] + math.floor(random() * days[i])

    @staticmethod
    def _full_name(family: NamePart, given: NamePart) -> FullName:
        return FullName(
            f"{family.kanji} {given.kanji}",
            f"{family.hiragana} {given.hiragana}",
            f"{family.katakana} {given.katakana}",
            f"{family.half_width_katakana} {given.half_width_katakana}",
            f"{family.romaji} {given.romaji}",
            f"{family.ascii} {given.ascii}",
            f"{family.passport} {given.passport}",
        )

    def _key_of(self, entry: Entry) -> str:
        if entry.key is None:
            entry.key = written_key(entry.kanji)
        return entry.key

    def _fame_of(self, entry: Entry) -> str:
        if entry.fame is None:
            entry.fame = famous_key(self._key_of(entry))
        return entry.fame

    def _blocked(self, o: Options, family: Entry, given: Entry, excluded: set[str]) -> bool:
        if (
            o.get("avoid_famous") is not False
            and name_hash(self._fame_of(family) + self._fame_of(given)) in self._famous()
        ):
            return True
        return bool(excluded) and self._key_of(family) + self._key_of(given) in excluded

    @staticmethod
    def _excluded(o: Options) -> set[str]:
        return {written_key(name) for name in o.get("exclude") or ()}

    def _when(self, o: Options) -> tuple[int, _Span]:
        today = today_in_japan(o.get("today"))
        return today, self._span(o, today)

    def _make_person(
        self,
        o: Options,
        random: Random,
        gender: str,
        family_entry: Entry | None = None,
        excluded: set[str] | None = None,
        when: tuple[int, _Span] | None = None,
    ) -> Person:
        today, years = when or self._when(o)
        if excluded is None:
            excluded = self._excluded(o)
        given_pool = self._given_pool(o, gender, years)
        surname = family_entry or self._pick(self._surname_pool(self._for_family(o)), random)
        entry = self._pick(given_pool, random)
        tries = 1
        while self._blocked(o, surname, entry, excluded):
            if tries >= 100:
                _fail(
                    "every name drawn is a famous person's or an excluded one; "
                    "ask for other options, or set avoid_famous=False"
                )
            if family_entry is None and tries % 4 == 0:
                surname = self._pick(self._surname_pool(self._for_family(o)), random)
            entry = self._pick(given_pool, random)
            tries += 1
        given = self._given_name(entry)
        sex: Gender
        if gender == "unisex":
            sex = "male" if random() < self._male_share(entry) else "female"
        else:
            sex = "male" if gender == "male" else "female"
        family = self._name_part(surname)
        day = self._birth(entry, years, random)
        y, m, d = civil(day)
        if y < 1:
            _fail("a birth date before the year 1 cannot be a date")
        ty, tm, td = civil(today)
        age = ty - y - ((tm, td) < (m, d))
        region = o.get("region") or None
        return Person(family, given, sex, self._full_name(family, given), date_of(day), age, region)

    @staticmethod
    def _gender_for(o: Options, random: Random) -> str:
        gender: str = o.get("gender") or "any"
        return ("female" if random() < 0.5 else "male") if gender == "any" else gender

    def person(self, **options: Unpack[PersonOptions]) -> Person:
        """One made-up person: a real family name, a given name that fits the gender and era, a birth date and an age.

        With a seed it is the same person on every machine, and the same one the JavaScript package gives.
        Set `today` too for output that never changes.
        """
        self._check(options)
        random = create_random(options.get("seed"))
        return self._make_person(options, random, self._gender_for(options, random))

    def person_stream(self, *, random: Random | None = None, **options: Unpack[PersonOptions]) -> PersonStream:
        """An endless, seeded stream of people. `random` replaces the seed with your own source of numbers in [0, 1)."""
        self._check(options)
        source = random
        if source is None:
            numbers = create_random(options.get("seed"))
        else:
            if not callable(source):
                _wrong_type(f"random must be a function; got {source!r}")
            if options.get("seed") is not None:
                _fail("random must be used without seed")

            def numbers() -> float:
                n = source()
                if not isinstance(n, (int, float)):
                    _wrong_type(f"random must return a number; got {n!r}")
                if not 0 <= n < 1:
                    _fail("random must return a number in [0, 1)")
                return n

        def make(over: Options) -> Person:
            if over.get("seed") is not None:
                _fail("a stream's seed or random function is set when the stream is made")
            o = {**options, **over}
            self._check(o)
            return self._make_person(o, numbers, self._gender_for(o, numbers))

        return PersonStream(make)

    def iter_people(self, count: int = 10, **options: Unpack[PeopleOptions]) -> Iterator[Person]:
        """The people of `people`, one at a time, for long lists."""
        self._check(options, ("female_share", "unique"))
        if not _whole(count):
            _wrong_type(f"count must be an int; got {count!r}")
        if count < 0:
            _fail(f"count must be a whole number, 0 or more; got {count}")
        share = options.get("female_share", 0.5)
        if isinstance(share, bool) or not isinstance(share, (int, float)):
            _wrong_type(f"female_share must be a number; got {share!r}")
        if not 0 <= share <= 1:
            _fail(f"female_share must be 0 to 1; got {share}")
        random = create_random(options.get("seed"))
        asked: str = options.get("gender") or "any"
        unique = options.get("unique", True)
        excluded = self._excluded(options)
        when = self._when(options)

        def generate() -> Iterator[Person]:
            # with gender "any", exactly round(count × female_share) women, in a random order
            women_left = _round(count * share)
            seen: set[str] = set()
            for i in range(count):
                gender = "male" if asked == "any" else asked
                if asked == "any" and random() < women_left / (count - i):
                    gender = "female"
                    women_left -= 1
                for _ in range(200):
                    person = self._make_person(options, random, gender, None, excluded, when)
                    if unique == "written":
                        key = written_key(person.name.kanji)
                    else:
                        key = f"{person.name.kanji}|{person.name.hiragana}"
                    if not unique or key not in seen:
                        break
                else:
                    _fail(
                        f"could not find {count} different names with these options; ask for fewer, or set unique=False"
                    )
                seen.add(key)
                yield person

        return generate()

    def people(self, count: int = 10, **options: Unpack[PeopleOptions]) -> list[Person]:
        """Many made-up people, half women, never the same name and reading twice unless unique=False."""
        return list(self.iter_people(count, **options))

    def family(self, children: int = 2, **options: Unpack[PersonOptions]) -> Family:
        """Two parents and their children, sharing one family name, with birth years that fit."""
        self._check(options)
        random = create_random(options.get("seed"))
        if not _whole(children):
            _wrong_type(f"children must be an int; got {children!r}")
        if not 0 <= children <= 12:
            _fail(f"children must be 0 to 12; got {children}")
        surname = self._pick(self._surname_pool(self._for_family(options)), random)
        asked_years = options.get("era") or options.get("decade") is not None or options.get("born")
        child_options: Options = options if asked_years else {**options, "born": (1985, 2020)}
        child_years = self._span(child_options, today_in_japan(options.get("today")))
        used: set[str] = set()
        excluded = self._excluded(options)

        def unique(o: Options, gender: str) -> Person:
            for _ in range(100):
                person = self._make_person(o, random, gender, surname, excluded)
                if person.given.kanji not in used and person.given.hiragana not in used:
                    used.update((person.given.kanji, person.given.hiragana))
                    return person
            _fail("could not find different given names for this family")

        kids = [
            unique(child_options, self._gender_for({"gender": options.get("gender")}, random)) for _ in range(children)
        ]
        first_child = min([c.birth_year for c in kids] + [child_years.to_year])
        parent = {**options, "born": (first_child - 38, first_child - 22), "era": None, "decade": None}
        parents = (unique({**parent, "gender": "male"}, "male"), unique({**parent, "gender": "female"}, "female"))
        return Family(parents[0].family, parents, tuple(sorted(kids, key=lambda c: c.birth_date)))

    def surname(self, **options: Unpack[PersonOptions]) -> NamePart:
        """A family name, picked by how common it is."""
        self._check(options)
        return self._name_part(self._pick(self._surname_pool(options), create_random(options.get("seed"))))

    def surnames(self, count: int = 10, **options: Unpack[PersonOptions]) -> list[NamePart]:
        """Several different family names."""
        self._check(options)
        random = create_random(options.get("seed"))
        return [self._name_part(e) for e in self._distinct(count, self._surname_pool(options), random)]

    def given_name(self, **options: Unpack[PersonOptions]) -> GivenName:
        """A given name, picked by how common it is for the gender and era asked for."""
        self._check(options)
        random = create_random(options.get("seed"))
        years = self._span(options, today_in_japan(options.get("today")))
        return self._given_name(self._pick(self._given_pool(options, options.get("gender") or "any", years), random))

    def given_names(self, count: int = 10, **options: Unpack[PersonOptions]) -> list[GivenName]:
        """Several different given names."""
        self._check(options)
        random = create_random(options.get("seed"))
        years = self._span(options, today_in_japan(options.get("today")))
        pool = self._given_pool(options, options.get("gender") or "any", years)
        return [self._given_name(e) for e in self._distinct(count, pool, random)]

    def _distinct(self, count: int, pool: _Pool, random: Random) -> list[Entry]:
        """`count` different names: drawn by weight, then, when draws keep repeating, the most common not yet drawn."""
        if not _whole(count):
            _wrong_type(f"count must be an int; got {count!r}")
        if count < 0:
            _fail(f"count must be a whole number, 0 or more; got {count}")
        if len(pool.entries) < count:
            _fail(f"only {len(pool.entries)} different names fit these options")
        out: dict[Entry, None] = {}
        tries = 0
        while len(out) < count and tries < count * 20 + 50:
            out[self._pick(pool, random)] = None
            tries += 1
        if len(out) < count:
            for entry in sorted(pool.entries, key=lambda e: -e.count):
                out[entry] = None
                if len(out) == count:
                    break
        return list(out)
