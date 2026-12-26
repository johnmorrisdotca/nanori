"""Kana to romaji for names and typed searches, and romaji back to kana."""

from __future__ import annotations

import re
import unicodedata
from collections.abc import Sequence
from typing import Literal, get_args

from ._data import check_choice
from ._jsre import SPACE
from ._kana import normalize_kana

RomajiStyle = Literal[
    "hepburn", "ascii", "passport", "modified-hepburn", "hepburn-passport", "kunrei", "nihon-shiki", "keyboard"
]


def _pairs(text: str) -> dict[str, str]:
    words = text.split()
    return dict(zip(words[::2], words[1::2], strict=True))


_BASE = _pairs(
    """あ a い i う u え e お o
    か ka き ki く ku け ke こ ko が ga ぎ gi ぐ gu げ ge ご go
    さ sa し shi す su せ se そ so ざ za じ ji ず zu ぜ ze ぞ zo
    た ta ち chi つ tsu て te と to だ da ぢ ji づ zu で de ど do
    な na に ni ぬ nu ね ne の no
    は ha ひ hi ふ fu へ he ほ ho ば ba び bi ぶ bu べ be ぼ bo ぱ pa ぴ pi ぷ pu ぺ pe ぽ po
    ま ma み mi む mu め me も mo や ya ゆ yu よ yo
    ら ra り ri る ru れ re ろ ro わ wa ゐ i ゑ e を o ん n ゔ vu
    ぁ a ぃ i ぅ u ぇ e ぉ o ゃ ya ゅ yu ょ yo ゎ wa"""
)
_Y_SOUNDS = _pairs("し sh ち ch じ j ぢ j")
_SMALL_Y = _pairs("ゃ a ゅ u ょ o")
_SMALL_V = _pairs("ぁ a ぃ i ぅ u ぇ e ぉ o")
_VOWELS = "aiueo"
_KUNREI = _pairs("sh s ch t ts t f h j z")
_PASSPORT = _pairs(
    """she shie che chie je jie ti tei di dei dyu deyu wi ui we ue wo uo
    fa fua fi fui fe fue fo fuo va ba vi bi vu bu ve be vo bo"""
)
_KEYBOARD = _pairs(
    "ゐ wi ゑ we を wo ゎ ゎ 。 . 、 , ・ / 〜 ~ ！ ! ？ ? ： : （ ( ） ) ［ [ ］ ] ｛ { ｝ } 「 ‘ 」 ’ 『 “ 』 ”"
)
_KEYBOARD["\u3000"] = " "

_KATA = re.compile("[ァ-ヴヷ-ヺ]")
_KATA_KEEPS = re.compile("[・ヵヶ]")
_Y_BEFORE = re.compile("[きぎくしじちぢにひびぴふみりゔ]")


def _keyboard(text: str) -> str:
    # ー is expanded before katakana are folded, so a vowel written in hiragana stays apart from a katakana long sound
    kana = []
    prolongation = "-"
    for ch in text:
        if ch == "ー":
            kana.append(prolongation)
        elif _KATA.fullmatch(ch):
            hiragana = chr(ord(ch) - 0x60)
            ending = _KEYBOARD.get(hiragana, _BASE.get(hiragana, hiragana))[-1]
            at = _VOWELS.find(ending)
            prolongation = "あいうえお"[at] if at >= 0 else ""
            kana.append(hiragana)
        else:
            kana.append(ch)
            if not _KATA_KEEPS.fullmatch(ch):
                prolongation = "-"
    chars = "".join(kana)
    out = []
    double = False
    i = 0
    while i < len(chars):
        ch = chars[i]
        after = chars[i + 1] if i + 1 < len(chars) else ""
        if ch == "っ":
            double = True
            i += 1
            continue
        roma = _KEYBOARD.get(ch, _BASE.get(ch, ch))
        small = _SMALL_Y.get(after) or (_SMALL_V[after] if after in ("ぃ", "ぇ") else None)
        if small and _Y_BEFORE.fullmatch(ch):
            head = _Y_SOUNDS.get(ch)
            stem = roma[:-1] if head is None else head
            roma = head + small if head and after != "ぃ" else stem + "y" + small
            i += 1
        elif not double and ch == "ん" and after and after in "あいうえおやゆよ":
            roma += "'"
        if double and ch in _BASE and re.match("[bcdfghjkmprstvwz]", roma):
            out.append("t" if roma.startswith("ch") else roma[0])
        out.append(roma)
        double = False
        i += 1
    return "".join(out)


_REPEATS = re.compile("[ゝゞヽヾ]")
_Y_HEADS = re.compile("[きぎしじちぢにひびぴみり]")


def _syllables(pieces: Sequence[str], passport: bool, kunrei: bool, nihon: bool) -> list[tuple[str, int]]:
    """The syllables of the reading, each with the piece (kanji or morpheme) it belongs to."""
    chars: list[tuple[str, int]] = []
    for index, piece in enumerate(pieces):
        previous = chars[-1][0] if chars else ""
        kana = normalize_kana(previous + piece)[len(previous) :] if _REPEATS.match(piece) else normalize_kana(piece)
        chars.extend((ch, index) for ch in kana)
    out: list[tuple[str, int]] = []
    double = False
    i = 0
    while i < len(chars):
        ch, seg = chars[i]
        after = chars[i + 1][0] if i + 1 < len(chars) else ""
        if ch == "っ":
            double = True
            i += 1
            continue
        if after in _SMALL_Y and _Y_HEADS.fullmatch(ch):
            syl = _Y_SOUNDS.get(ch, _BASE[ch][:-1] + "y") + _SMALL_Y[after]
            i += 1
        elif after == "ぇ" and ch in "しちじ":
            syl = _Y_SOUNDS.get(ch, "") + "e"
            i += 1
        elif after in _SMALL_V and ch in "ふゔうてでつ":
            head = {"ふ": "f", "ゔ": "v", "う": "w", "て": "t", "で": "d", "つ": "ts"}[ch]
            syl = head + _SMALL_V[after]
            i += 1
        elif ch == "ー":
            syl = "ー"
        elif passport and after == "ゅ" and ch == "で":
            syl = "dyu"
            i += 1
        else:
            syl = _BASE.get(ch, ch)
        if passport:
            syl = _PASSPORT.get(syl, syl)
        if kunrei:
            # of ts and f only tsu and fu are spelled otherwise; tsa and fa stay as they are
            match = re.fullmatch("(sh(?=.$)|ch(?=.$)|j(?=.$)|ts(?=u$)|f(?=u$))([aiueo])", syl)
            if match:
                head, vowel = match[1], match[2]
                syl = _KUNREI[head] + ("y" if vowel != "i" and head in ("sh", "ch", "j") else "") + vowel
            if nihon:
                if ch in ("ぢ", "づ"):
                    syl = "d" + syl[1:]
                if ch in ("ゐ", "ゑ", "を"):
                    syl = "w" + syl
        if double and syl:
            syl = ("t" if syl.startswith("ch") else syl[0]) + syl
        double = False
        out.append((syl, out[-1][1] if ch == "ー" and out else seg))
        i += 1
    if double:
        out.append(("t", chars[-1][1] if chars else 0))
    return out


_PASSPORT_END = re.compile(f"[{SPACE}・]")
_AFTER_N = re.compile("[aiueoy]")


def to_romaji(kana: str | Sequence[str], style: RomajiStyle = "hepburn") -> str:
    """Kana to romaji.

    `kana` may be the reading split into the kana of each kanji: long vowels are joined only inside one piece,
    so 井上 (["い", "のうえ"]) is Inoue, not Inōe. The result is in lower case, except in passport style.
    """
    check_choice("style", style, get_args(RomajiStyle))
    if style == "keyboard":
        return _keyboard(kana if isinstance(kana, str) else "".join(kana))
    passport = style in ("passport", "hepburn-passport")
    nihon = style == "nihon-shiki"
    kunrei = nihon or style == "kunrei"
    vowels = "âîûêô" if kunrei else "" if passport or style == "ascii" else "āīūēō"
    parts = _syllables([kana] if isinstance(kana, str) else kana, passport, kunrei, nihon)
    out: list[str] = []
    for i, (syl, seg) in enumerate(parts):
        prev_syl, prev_seg = parts[i - 1] if i else ("", -1)
        last = out[-1] if out else ""
        prev = last[-1:]
        # ー always lengthens the vowel before it; a written vowel only within one piece, never after の, nor い after i
        at = _VOWELS.find(prev) if prev else -1
        vowel = vowels[at] if 0 <= at < len(vowels) else ""
        if syl == "ー":
            if vowel:
                out[-1] = last[:-1] + vowel
            continue
        after = parts[i + 1][0] if i + 1 < len(parts) else None
        last_o = passport and (after is None or bool(_PASSPORT_END.match(after)))
        same = (
            syl == prev
            and syl != "i"
            and prev_syl != "n"
            and syl in _VOWELS
            and not (syl == "o" and (last_o or prev_syl == "no"))
            and (not passport or syl in ("o", "u"))
        )
        ou = syl == "u" and prev == "o" and prev_syl != "n" and after != "e"
        if (same or ou) and seg == prev_seg and prev_syl:
            if vowel:
                out[-1] = last[:-1] + vowel
            continue
        if prev_syl == "n" and syl:
            if _AFTER_N.match(syl) and not passport:
                out.append("'")
            if passport and syl[0] in "bmp":
                out[-1] = last[:-1] + "m"
        if syl:
            out.append(syl)
    romaji = "".join(out)
    return romaji.upper() if passport else romaji


def capitalize(text: str) -> str:
    """The first letter in upper case (satō becomes Satō)."""
    if not text or text[0] > "\uffff":
        return text
    return text[0].upper() + text[1:]


def _back() -> list[tuple[str, str]]:
    back = [(roma, kana) for kana, roma in _BASE.items() if kana not in "ぁぃぅぇぉゃゅょゎゐゑをぢづ"]
    for ch in "きぎにひびぴみり":
        back += [(_BASE[ch][:-1] + "y" + vowel, ch + small) for small, vowel in _SMALL_Y.items()]
    for ch, head in _Y_SOUNDS.items():
        if ch != "ぢ":
            back += [(head + vowel, ch + small) for small, vowel in _SMALL_Y.items()]
    back += _pairs(
        """fa ふぁ fi ふぃ fe ふぇ fo ふぉ thi てぃ di でぃ twu とぅ tsa つぁ tsi つぃ tse つぇ tso つぉ
        va ゔぁ vi ゔぃ ve ゔぇ
        vo ゔぉ we うぇ wi うぃ wo を che ちぇ she しぇ je じぇ si し ti ち tu つ hu ふ zi じ sya しゃ syu しゅ syo しょ
        tya ちゃ tyu ちゅ tyo ちょ zya じゃ zyu じゅ zyo じょ jya じゃ jyu じゅ jyo じょ"""
    ).items()
    return sorted(back, key=lambda pair: -len(pair[0]))


_BACK = _back()
_UNMACRON = str.maketrans(_pairs("ā aa ī ii ū uu ē ee ō ou â aa î ii û uu ê ee ô ou"))
_GAPS = re.compile(f"[{SPACE}-]")


def from_romaji(romaji: str) -> str | None:
    """Romaji to hiragana, or None when the text is not romaji. ō becomes おう; write "oo" for おお."""
    text = unicodedata.normalize("NFC", romaji).lower().translate(_UNMACRON).replace("’", "'")
    text = _GAPS.sub("", text)
    out = []
    i = 0
    length = len(text)
    while i < length:
        ch = text[i]
        after = text[i + 1] if i + 1 < length else ""
        if ch == "'":
            i += 1
        elif ch == "n" and (not after or after not in "aiueoy"):
            out.append("ん")
            i += 2 if after == "'" else 1
        elif ch == "m" and after and after in "bmp":
            out.append("ん")
            i += 1
        elif (after == ch and ch not in "aiueon") or text.startswith("tch", i):
            out.append("っ")
            i += 1
        else:
            for roma, kana in _BACK:
                if text.startswith(roma, i):
                    out.append(kana)
                    i += len(roma)
                    break
            else:
                return None
    return "".join(out)


_OH = re.compile("oh(?![aiueo])")
_NASAL = re.compile("m(?=[bmp])")


def romaji_key(romaji: str) -> str:
    """A loose key for matching romaji however it was typed: "Satō", "Satou", "Satoh" and "SATO" all give "sato"."""
    text = unicodedata.normalize("NFD", romaji.lower())
    text = re.sub("[^a-z]", "", re.sub("[\u0300-\u036f]", "", text))
    text = re.sub("o[ou]", "o", _OH.sub("o", text)).replace("uu", "u")
    return _NASAL.sub("n", text)
