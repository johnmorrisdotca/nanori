"""Looking names up in one data set: spellings, readings, search, splitting a full name, checking furigana."""

from __future__ import annotations

import math
import re
import unicodedata
from collections.abc import Callable
from functools import cache, cached_property

from ._data import check_choice, lists
from ._entries import Entry, KanjiRow, famous, givens, kanji_rows, surnames, variant_of
from ._jsre import SPACE, log1p, trim, utf16_length
from ._kana import is_kana, is_kanji_char, normalize_kana, normalize_width, to_hiragana
from ._romaji import capitalize, from_romaji, romaji_key, to_romaji
from ._selectors import characters, without_selectors
from ._types import (
    Abstention,
    EdgeCase,
    GenderOption,
    GivenGender,
    GivenName,
    KanjiInfo,
    KanjiList,
    KanjiReading,
    NameKind,
    NamePart,
    NameReading,
    ReadingCheck,
    ReadingFit,
    Spelling,
    SplitAnalysis,
    SplitCandidate,
    SplitEvidence,
    SplitResult,
    Stats,
)

# No name comes near this many characters: past it a reading is not shared out kanji by kanji
_LONGEST_NAME = 64
# The most kana one character is read with in a name, rounded well up
_LONGEST_READING = 12
_SPACE = re.compile(f"[{SPACE}]")
_SPACE_RUN = re.compile(f"[{SPACE}]+")
_ROMAJI_TEXT = re.compile("[a-zA-ZÀ-ſ'’ -]+")
_LATIN = re.compile("[a-zA-Z]")
_KINDS = ("family", "given")


def _check_kind(kind: str | None) -> None:
    if kind is not None:
        check_choice("kind", kind, _KINDS)


@cache
def _name_text() -> re.Pattern[str]:
    ranges = "".join(f"\\U{first:08x}-\\U{last:08x}" for first, last in lists()["nameScripts"])
    return re.compile(f"[々〆ヶヵノ之ー{ranges}]+")


class Lookups:
    """The lookups over one data set, read the first time one is used."""

    def __init__(
        self, surnames: tuple[str, ...], given: tuple[str, ...], kanji: tuple[str, ...], famous: tuple[str, ...]
    ) -> None:
        self._files = (surnames, given, kanji, famous)

    @cached_property
    def _surname_rows(self) -> list[Entry]:
        return surnames(self._files[0])

    @cached_property
    def _given_rows(self) -> list[Entry]:
        return givens(self._files[1])

    @cached_property
    def _kanji_table(self) -> dict[str, KanjiRow]:
        return kanji_rows(self._files[2])

    @cached_property
    def _famous_hashes(self) -> set[int]:
        return famous(self._files[3])

    def _surnames(self) -> list[Entry]:
        return self._surname_rows

    def _givens(self) -> list[Entry]:
        return self._given_rows

    def _kanji(self) -> dict[str, KanjiRow]:
        return self._kanji_table

    def _famous(self) -> set[int]:
        return self._famous_hashes

    def _entries(self, kind: NameKind | None) -> list[Entry]:
        if kind == "family":
            return self._surnames()
        if kind == "given":
            return self._givens()
        return self._surnames() + self._givens()

    # filled in by the generator
    def kanji_list(self, char: str) -> KanjiList:
        raise NotImplementedError

    def _gender_of(self, entry: Entry) -> GivenGender:
        raise NotImplementedError

    def _name_part(self, entry: Entry) -> NamePart:
        raise NotImplementedError

    def _given_name(self, entry: Entry) -> GivenName:
        raise NotImplementedError

    def _named_part(self, entry: Entry) -> NamePart:
        raise NotImplementedError

    # ---------- lookups ----------
    @staticmethod
    def _reading_of(text: str) -> str | None:
        """The reading in hiragana for kana or romaji; None when it is neither."""
        t = trim(normalize_width(text))
        kana = normalize_kana(_SPACE.sub("", t))
        if is_kana(kana):
            return kana
        if _ROMAJI_TEXT.fullmatch(unicodedata.normalize("NFC", t)):
            return from_romaji(t)
        return None

    def _romaji_key_of(self, entry: Entry) -> str:
        if entry.romaji_key is None:
            entry.romaji_key = romaji_key(to_romaji(entry.pieces or [entry.kana], "ascii"))
        return entry.romaji_key

    def _spelling(self, e: Entry) -> Spelling:
        gender = self._gender_of(e) if e.kind == "given" else None
        kind: NameKind = "given" if e.kind == "given" else "family"
        return Spelling(e.kanji, e.kana, capitalize(to_romaji(e.pieces or [e.kana])), kind, gender, e.count)

    def ways_to_write(self, reading: str, *, kind: NameKind | None = None) -> list[Spelling]:
        """Every way of writing a name, found by its reading in kana or romaji, most common first."""
        _check_kind(kind)
        kana = self._reading_of(reading)
        width = normalize_width(reading)
        key = romaji_key(width) if _LATIN.search(width) else None
        hits = [
            e
            for e in self._entries(kind)
            if (kana is not None and e.kana == kana) or (key is not None and self._romaji_key_of(e) == key)
        ]
        return [self._spelling(e) for e in sorted(hits, key=lambda e: -e.count)]

    @cached_property
    def _by_written(self) -> dict[str, list[Entry]]:
        found: dict[str, list[Entry]] = {}
        for e in self._entries(None):
            found.setdefault(e.kanji, []).append(e)
        return found

    def _named(self, text: str, kind: str | None = None) -> list[Entry]:
        matches = self._by_written.get(without_selectors(text), [])
        return [e for e in matches if e.kind == kind] if kind else list(matches)

    def readings_of(self, written: str, *, kind: NameKind | None = None) -> list[Spelling]:
        """Every reading of a written name (林 is はやし), most common first."""
        _check_kind(kind)
        matches = self._named(trim(normalize_width(written)), kind)
        return [self._spelling(e) for e in sorted(matches, key=lambda e: -e.count)]

    def search(
        self, query: str, *, kind: NameKind | None = None, gender: GenderOption | None = None, limit: float = 100
    ) -> list[NamePart]:
        """Names whose kanji, kana, romaji or kanji meanings contain the query, most common first.

        `limit` may be math.inf for all of them.
        """
        _check_kind(kind)
        if gender is not None:
            check_choice("gender", gender, ("male", "female", "unisex", "any"))
        q = trim(without_selectors(normalize_width(query)))
        if limit != math.inf and not isinstance(limit, int):
            raise TypeError(f"nanori: limit must be an int or math.inf; got {limit!r}")
        if limit < 0:
            raise ValueError(f"nanori: limit must be a whole number, 0 or more; got {limit}")
        if not q:
            return []
        kana = self._reading_of(q)
        key = romaji_key(q) if _LATIN.search(q) else None
        lower = q.lower()
        word = re.compile(rf"\b{lower}", re.ASCII) if re.fullmatch("[a-z ]{3,64}", lower) else None
        rows = self._kanji()

        def hit(e: Entry) -> bool:
            if gender and gender != "any" and e.kind == "given" and self._gender_of(e) != gender:
                return False
            if q in e.kanji or (kana and kana in e.kana):
                return True
            if key and key in self._romaji_key_of(e):
                return True
            if word is None:
                return False
            return any(ch in rows and word.search(rows[ch].meaning.lower()) for ch in e.kanji)

        hits = sorted((e for e in self._entries(kind) if hit(e)), key=lambda e: -e.count)
        if limit != math.inf:
            hits = hits[: int(limit)]
        return [self._named_part(e) for e in hits]

    def kanji_info(self, char: str) -> KanjiInfo | None:
        """A kanji's meaning, strokes, list and name readings; None for what the data does not hold."""
        ch = without_selectors(char)
        row = self._kanji().get(ch)
        which = self.kanji_list(ch)
        if row is None and which == "other":
            return None
        readings = tuple(NameReading(r, n) for r, n in row.readings) if row else ()
        return KanjiInfo(ch, row.meaning if row else "", row.strokes if row else None, which, readings)

    # ---------- handling real names ----------
    def split_name_candidates(self, name: str, reading: str | None = None) -> SplitAnalysis:
        """The places a full name may be divided, strongest first, with the evidence and an explicit abstention."""
        text = trim(_SPACE_RUN.sub(" ", normalize_width(name)))
        kana = None if reading is None else normalize_kana(_SPACE.sub("", reading))
        if not text:
            return SplitAnalysis(None, (), "too-short")
        if not _name_text().fullmatch(without_selectors(text).replace(" ", "")) or (
            kana is not None and not is_kana(kana)
        ):
            return SplitAnalysis(None, (), "invalid-input")
        chars = characters(text)
        if len(chars) < 2:
            return SplitAnalysis(None, (), "too-short")
        separator = " " in text
        variants = variant_of()
        has_old = any(without_selectors(ch) in variants for ch in chars)

        def as_found(part: str, part_kind: str) -> str:
            # a part the data does not have as written is looked up with its old forms as the new (黑田 as 黒田)
            if not has_old or self._named(part, part_kind):
                return part
            return "".join(variants.get(ch, ch) for ch in without_selectors(part))

        def inspect(family: str, given: str) -> tuple[SplitCandidate, float, bool, int]:
            family_as, given_as = as_found(family, "family"), as_found(given, "given")
            families, given_entries = self._named(family_as, "family"), self._named(given_as, "given")
            family_count = sum(e.count for e in families)
            given_count = sum(e.count for e in given_entries)
            weight = 2 * log1p(family_count) + log1p(given_count)
            both = family_count > 0 and given_count > 0
            family_reading: str | None = None
            given_reading: str | None = None
            fit: ReadingFit | None = None
            rank = 0
            if kana is None or (not weight and not separator):
                if kana is None and not separator:
                    if families:
                        family_reading = max(families, key=lambda e: e.count).kana
                    if given_entries:
                        given_reading = max(given_entries, key=lambda e: e.count).kana
            else:
                fit = "mismatch"
                fits = len(chars) <= _LONGEST_NAME and utf16_length(kana) <= len(chars) * _LONGEST_READING
                for cut in range(1, len(kana) if fits else 1):
                    fr, gr = kana[:cut], kana[cut:]
                    fv = self.check_reading(family_as, fr, "family").verdict
                    if fv not in ("known", "plausible"):
                        continue
                    gv = self.check_reading(given_as, gr, "given").verdict
                    if gv not in ("known", "plausible"):
                        continue
                    better = 1 + (fv == "known") + (gv == "known")
                    if better <= rank:
                        continue
                    rank = better
                    family_reading, given_reading = fr, gr
                    fit = "known" if rank == 3 else "plausible"
                    if rank == 3:
                        break
            evidence = SplitEvidence(separator, family_count, given_count)
            candidate = SplitCandidate(family, given, 0, family_reading, given_reading, fit, evidence=evidence)
            return candidate, weight, both, rank

        ranked = []
        if separator:
            family, _, given = text.partition(" ")
            ranked.append(inspect(family, given.replace(" ", "")))
        else:
            for cut in range(1, len(chars)):
                # a family or given name in the data has at most five characters
                if len(chars) > _LONGEST_NAME and cut > 5 and len(chars) - cut > 5:
                    continue
                option = inspect("".join(chars[:cut]), "".join(chars[cut:]))
                if option[1] or option[3]:
                    ranked.append(option)
        ranked.sort(key=lambda row: (-row[3], -row[2], -row[1]))
        first = ranked[0] if ranked else None
        comparable = [row for row in ranked if first and row[3] == first[3] and row[2] == first[2]]
        total: float = 0
        for row in comparable:
            total += row[1] or 1
        candidates = []
        for row in ranked:
            found, weight, _, _ = row
            share: float = 0
            if separator:
                share = 1
            elif row in comparable:
                sure = 1 if len(comparable) == 1 and weight > 3 else 0.9
                scaled = ((weight or 1) / total) * sure * 100
                share = (math.floor(scaled) + (scaled - math.floor(scaled) >= 0.5)) / 100
            cap = 0.5 if found.reading == "mismatch" else 0.9 if found.reading == "plausible" else 1
            candidates.append(
                SplitCandidate(
                    found.family,
                    found.given,
                    min(share, cap),
                    found.family_reading,
                    found.given_reading,
                    found.reading,
                    evidence=found.evidence,
                )
            )
        abstention: Abstention | None = None
        if first is None:
            abstention = "insufficient-evidence"
        elif kana is not None and not first[3]:
            abstention = "reading-mismatch"
        elif not separator and not first[2]:
            abstention = "insufficient-evidence"
        elif len(comparable) > 1 and comparable[1][1] >= 0.85 * first[1]:
            abstention = "ambiguous"
        return SplitAnalysis(None if abstention else candidates[0], tuple(candidates), abstention)

    def split_name(self, name: str, reading: str | None = None) -> SplitResult | None:
        """A full name written with no space, split into family and given name, with a confidence from 0 to 1.

        None when the text is too short or not a name. When the data says nothing, the split is a guess by length
        with a confidence of 0.2.
        """
        analysis = self.split_name_candidates(name, reading)
        if analysis.candidates:
            c = analysis.candidates[0]
            return SplitResult(c.family, c.given, c.confidence, c.family_reading, c.given_reading, c.reading)
        if analysis.abstention in ("invalid-input", "too-short"):
            return None
        chars = characters(trim(normalize_width(name)))
        cut = 2 if len(chars) >= 4 else 1
        return SplitResult(
            "".join(chars[:cut]), "".join(chars[cut:]), 0.2, reading=None if reading is None else "mismatch"
        )

    def check_reading(self, written: str, furigana: str, kind: NameKind | None = None) -> ReadingCheck:
        """Does this furigana fit this written name?

        "known" when real people write the name so, "plausible" when every kanji can take its share of the reading,
        "unlikely" otherwise, "invalid" when the input is not a name and kana. It is a warning, never a legal ruling.
        """
        _check_kind(kind)
        kana = normalize_kana(_SPACE.sub("", furigana))
        text = _SPACE.sub("", without_selectors(normalize_width(written)))
        if not is_kana(kana) or not _name_text().fullmatch(text):
            return ReadingCheck("invalid", None)
        rows = self._kanji()
        known = next((e for e in self._named(text, kind) if e.kana == kana), None)
        if known:
            parts = None
            if known.pieces:
                parts = tuple(KanjiReading(c, known.pieces[i]) for i, c in enumerate(known.kanji))
            return ReadingCheck("known", parts)
        if is_kana(text) and normalize_kana(text) == kana:
            return ReadingCheck("plausible", None)

        def readings(ch: str, prev: str | None = None) -> list[str]:
            if ch == "々" and prev:
                return readings(prev)
            if not is_kanji_char(ch):
                return [to_hiragana(ch)]
            row = rows.get(ch)
            base = [r for r, _ in row.readings] + row.kun if row else []
            out: dict[str, None] = {}
            for r in base:
                out[r] = None
                if r[0] in "かきくけこさしすせそたちつてとはひふへほ":
                    out[chr(ord(r[0]) + 1) + r[1:]] = None
                if len(r) > 1 and r[-1] in "つくちき":
                    out[r[:-1] + "っ"] = None
            return list(out)

        # the places that lead nowhere are remembered
        dead: set[tuple[int, int]] = set()

        def walk(i: int, p: int) -> list[str] | None:
            if i == len(text):
                return [] if p == len(kana) else None
            if (i, p) in dead:
                return None
            for r in sorted(readings(text[i], text[i - 1] if i else None), key=len, reverse=True):
                if not kana.startswith(r, p):
                    continue
                rest = walk(i + 1, p + len(r))
                if rest is not None:
                    return [r, *rest]
            dead.add((i, p))
            return None

        shares = None if len(text) > _LONGEST_NAME else walk(0, 0)
        if shares is None:
            return ReadingCheck("unlikely", None)
        return ReadingCheck("plausible", tuple(KanjiReading(c, shares[i]) for i, c in enumerate(text)))

    def edge_cases(self) -> list[EdgeCase]:
        """Real names that are hard for forms and databases, for testing them."""
        s, g = self._surnames(), self._givens()
        variants = variant_of()

        def first(rows: list[Entry], test: Callable[[Entry], object]) -> Entry | None:
            return max((e for e in rows if test(e)), key=lambda e: e.count, default=None)

        written: dict[str, int] = {}
        sounded: dict[str, int] = {}
        for e in g:
            written[e.kanji] = written.get(e.kanji, 0) + 1
            sounded[e.kana] = sounded.get(e.kana, 0) + 1

        def romaji(e: Entry) -> str:
            return to_romaji(e.pieces or [e.kana])

        def passport(e: Entry) -> str:
            return to_romaji(e.pieces or [e.kana], "passport")

        cases = [
            (
                "an old or variant kanji form (異体字), which many systems cannot store or match",
                first(s, lambda e: any(c in variants for c in e.kanji)),
            ),
            (
                "a kanji outside the jōyō and jinmeiyō lists, which a family name may keep",
                first(s, lambda e: any(self.kanji_list(c) == "other" for c in e.kanji)),
            ),
            ("a one-kanji family name", first(s, lambda e: len(e.kanji) == 1)),
            ("a family name of four or more kanji", first(s, lambda e: len(e.kanji) >= 4)),
            ("the repeat mark 々", first(s, lambda e: "々" in e.kanji)),
            ("a small ヶ or ノ inside a family name", first(s, lambda e: any(c in e.kanji for c in "ヶノ之"))),
            ("a given name in hiragana only", first(g, lambda e: is_kana(e.kanji) and e.kanji == e.kana)),
            ("a given name in katakana only", first(g, lambda e: is_kana(e.kanji) and e.kanji != e.kana)),
            ("a long reading on one kanji", first(g, lambda e: len(e.kanji) == 1 and len(e.kana) >= 4)),
            ("a reading that needs an apostrophe in romaji (Jun'ichi)", first(g, lambda e: "'" in romaji(e))),
            ("a long vowel at the start (Ō)", first(s, lambda e: romaji(e).startswith("ō"))),
            ("a doubled consonant (っ)", first(s, lambda e: "っ" in e.kana)),
            ("m before b, m or p in a passport (HOMMA, NAMBA)", first(s, lambda e: re.search("M[BMP]", passport(e)))),
            ("a given name of three kanji", first(g, lambda e: len(e.kanji) == 3)),
            ("a unisex given name", first(g, lambda e: self._gender_of(e) == "unisex")),
            ("one written form with several readings", first(g, lambda e: written[e.kanji] >= 4)),
            ("a reading written many ways", first(g, lambda e: sounded[e.kana] >= 10)),
            ("the longest reading", max(s + g, key=lambda e: len(e.kana), default=None)),
        ]
        return [EdgeCase(label, self._named_part(e)) for label, e in cases if e is not None]

    def stats(self) -> Stats:
        """Counts of what this data set holds."""
        s, g = self._surnames(), self._givens()
        genders = [self._gender_of(e) for e in g]
        scaled = (sum(e.count for e in s) / lists()["PEOPLE"]) * 10000
        coverage = (math.floor(scaled) + (scaled - math.floor(scaled) >= 0.5)) / 10000
        return Stats(
            len(s),
            len(g),
            genders.count("male"),
            genders.count("female"),
            genders.count("unisex"),
            len({e.kana for e in s + g}),
            len(self._kanji()),
            tuple(lists()["THEME_KEYS"]),
            coverage,
        )
