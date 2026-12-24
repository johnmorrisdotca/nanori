/** Kana to romaji for names and typed searches, and romaji back to kana. */
import { normalizeKana } from "./kana.ts";

const BASE: Record<string, string> = {
  あ: "a", い: "i", う: "u", え: "e", お: "o",
  か: "ka", き: "ki", く: "ku", け: "ke", こ: "ko", が: "ga", ぎ: "gi", ぐ: "gu", げ: "ge", ご: "go",
  さ: "sa", し: "shi", す: "su", せ: "se", そ: "so", ざ: "za", じ: "ji", ず: "zu", ぜ: "ze", ぞ: "zo",
  た: "ta", ち: "chi", つ: "tsu", て: "te", と: "to", だ: "da", ぢ: "ji", づ: "zu", で: "de", ど: "do",
  な: "na", に: "ni", ぬ: "nu", ね: "ne", の: "no",
  は: "ha", ひ: "hi", ふ: "fu", へ: "he", ほ: "ho", ば: "ba", び: "bi", ぶ: "bu", べ: "be", ぼ: "bo", ぱ: "pa", ぴ: "pi", ぷ: "pu", ぺ: "pe", ぽ: "po",
  ま: "ma", み: "mi", む: "mu", め: "me", も: "mo", や: "ya", ゆ: "yu", よ: "yo",
  ら: "ra", り: "ri", る: "ru", れ: "re", ろ: "ro", わ: "wa", ゐ: "i", ゑ: "e", を: "o", ん: "n", ゔ: "vu",
  ぁ: "a", ぃ: "i", ぅ: "u", ぇ: "e", ぉ: "o", ゃ: "ya", ゅ: "yu", ょ: "yo", ゎ: "wa",
};
const Y_SOUNDS: Record<string, string> = { し: "sh", ち: "ch", じ: "j", ぢ: "j" };
const SMALL_Y: Record<string, string> = { ゃ: "a", ゅ: "u", ょ: "o" };
const SMALL_V: Record<string, string> = { ぁ: "a", ぃ: "i", ぅ: "u", ぇ: "e", ぉ: "o" };
const VOWELS = "aiueo";
const KUNREI: Record<string, string> = { sh: "s", ch: "t", ts: "t", f: "h", j: "z" };
const PASSPORT: Record<string, string> = {
  she: "shie", che: "chie", je: "jie", ti: "tei", di: "dei", dyu: "deyu", wi: "ui", we: "ue", wo: "uo",
  fa: "fua", fi: "fui", fe: "fue", fo: "fuo", va: "ba", vi: "bi", vu: "bu", ve: "be", vo: "bo",
};
const KEYBOARD_OVERRIDES: Record<string, string> = {
  ゐ: "wi", ゑ: "we", を: "wo", ゎ: "ゎ",
  "　": " ", "。": ".", "、": ",", "・": "/", "〜": "~",
  "！": "!", "？": "?", "：": ":", "（": "(", "）": ")", "［": "[", "］": "]", "｛": "{", "｝": "}",
  "「": "‘", "」": "’", "『": "“", "』": "”",
};

/**
 * How romaji is written. "hepburn" is modified Hepburn (as in Kenkyūsha's dictionary and the Library of Congress table): long vowels with a
 * macron (Satō, Sarī), ん as n before every consonant (Honma, Nanba) and n' before a vowel or y (Jun'ichi). "ascii" is the same without
 * macrons or long vowels (Sato). "passport" is the Hepburn of Japanese passports (the Ministry of Foreign Affairs' table): upper case,
 * no long vowels (SATO, YUKO, SARI), M before B, M and P (HOMMA, NAMBA), no apostrophe.
 *
 * "modified-hepburn" and "hepburn-passport" are the explicit names for "hepburn" and "passport". "kunrei" and "nihon-shiki" use
 * circumflexes for long vowels. Nihon-shiki distinguishes the kana that Kunrei merges (for example ぢ is di, not zi).
 *
 * "keyboard" keeps written vowels for typed searches (とうきょう is toukyou). After a katakana vowel sound, ー repeats the vowel.
 * In hiragana, ー gives a hyphen.
 * ん gives n, with an apostrophe before a full-size vowel or y kana (じゅんいち is jun'ichi, はんのう is hannou).
 *
 * In the other styles, a long vowel is joined only inside one piece of a reading: give the reading split by kanji when you have it, since まつうら as one
 * string is MATSURA, while ["まつ", "うら"] (松浦) is MATSUURA.
 *
 * @example
 * ```ts
 * import { toRomaji, type RomajiStyle } from "@johnmorrisdotca/nanori/romaji";
 *
 * const style: RomajiStyle = "ascii";
 * console.log(toRomaji("さとう", style));
 * ```
 */
export type RomajiStyle = "hepburn" | "ascii" | "passport" | "modified-hepburn" | "hepburn-passport" | "kunrei" | "nihon-shiki" | "keyboard";

function keyboardRomaji(text: string): string {
  // Expand ー before folding katakana so a vowel written in hiragana stays distinct from a katakana prolongation.
  let kana = "";
  let prolongation = "-";
  for (const ch of text) {
    if (ch === "ー") {
      kana += prolongation;
    } else if (/[ァ-ヴヷ-ヺ]/u.test(ch)) {
      const hiragana = String.fromCharCode(ch.charCodeAt(0) - 0x60);
      const ending = (KEYBOARD_OVERRIDES[hiragana] ?? BASE[hiragana] ?? hiragana).slice(-1);
      prolongation = "あいうえお"[VOWELS.indexOf(ending)] ?? "";
      kana += hiragana;
    } else {
      kana += ch;
      if (!/[・ヵヶ]/u.test(ch)) prolongation = "-";
    }
  }

  let out = "";
  let double = false;
  const chars = [...kana];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]!;
    const next = chars[i + 1] ?? "";
    if (ch === "っ") {
      double = true;
      continue;
    }
    let roma = KEYBOARD_OVERRIDES[ch] ?? BASE[ch] ?? ch;
    const small = SMALL_Y[next] ?? (next === "ぃ" || next === "ぇ" ? SMALL_V[next] : undefined);
    if (small && /[きぎくしじちぢにひびぴふみりゔ]/u.test(ch)) {
      const head = Y_SOUNDS[ch];
      roma = head && next !== "ぃ" ? head + small : (head ?? roma.slice(0, -1)) + "y" + small;
      i++;
    } else if (!double && ch === "ん" && /[あいうえおやゆよ]/u.test(next)) {
      roma += "'";
    }
    if (double && BASE[ch] && /^[bcdfghjkmprstvwz]/.test(roma)) {
      out += roma.startsWith("ch") ? "t" : roma[0];
    }
    out += roma;
    double = false;
  }
  return out;
}

/** The syllables of the reading, each with the piece (kanji or morpheme) it belongs to. */
function syllables(pieces: readonly string[], passport: boolean, kunrei: boolean, nihon: boolean): Array<[string, number]> {
  // Keep piece boundaries for long vowels; expand iteration marks across adjoining pieces.
  const chars: Array<[string, number]> = [];
  for (const [index, piece] of pieces.entries()) {
    const previous = chars.at(-1)?.[0] ?? "";
    const kana = /^[ゝゞヽヾ]/u.test(piece) ? normalizeKana(previous + piece).slice(previous.length) : normalizeKana(piece);
    for (const ch of kana) chars.push([ch, index]);
  }
  const out: Array<[string, number]> = [];
  let double = false;
  for (let i = 0; i < chars.length; i++) {
    const [ch, seg] = chars[i]!;
    const next = chars[i + 1]?.[0];
    if (ch === "っ") {
      double = true;
      continue;
    }
    let syl: string;
    if (next && SMALL_Y[next] && /[きぎしじちぢにひびぴみり]/.test(ch)) {
      syl = (Y_SOUNDS[ch] ?? BASE[ch]!.slice(0, -1) + "y") + SMALL_Y[next];
      i++;
    } else if (next === "ぇ" && /[しちじ]/.test(ch)) {
      syl = (Y_SOUNDS[ch] ?? "") + "e";
      i++;
    } else if (next && SMALL_V[next] && /[ふゔうてでつ]/.test(ch)) {
      const head = ({ ふ: "f", ゔ: "v", う: "w", て: "t", で: "d", つ: "ts" } as Record<string, string>)[ch]!;
      syl = head + SMALL_V[next]!;
      i++;
    } else if (ch === "ー") syl = "ー";
    else if (passport && next === "ゅ" && ch === "で") {
      syl = "dyu";
      i++;
    } else syl = BASE[ch] ?? ch;
    if (passport) syl = PASSPORT[syl] ?? syl;
    if (kunrei) {
      // of ts and f only tsu and fu are spelled otherwise; tsa and fa stay as they are
      syl = syl.replace(/^(sh(?=.$)|ch(?=.$)|j(?=.$)|ts(?=u$)|f(?=u$))([aiueo])$/, (_, head: string, vowel: string) =>
        KUNREI[head] + (vowel !== "i" && /^(sh|ch|j)$/.test(head) ? "y" : "") + vowel);
      if (nihon) {
        if (ch === "ぢ" || ch === "づ") syl = "d" + syl.slice(1);
        if (ch === "ゐ" || ch === "ゑ" || ch === "を") syl = "w" + syl;
      }
    }
    if (double && syl) syl = (syl.startsWith("ch") ? "t" : syl[0]) + syl;
    double = false;
    out.push([syl, ch === "ー" && out.length ? out[out.length - 1]![1] : seg]);
  }
  if (double) out.push(["t", chars[chars.length - 1]?.[1] ?? 0]);
  return out;
}

/**
 * Kana to romaji. `kana` may be the reading split into the kana of each kanji: long vowels are joined only inside one piece, so 井上 (い, のうえ) is Inoue, not Inōe.
 *
 * @param kana The reading in kana, or an array of the reading of each piece.
 * @param style `"modified-hepburn"` (default), `"hepburn-passport"`, `"kunrei"`, `"nihon-shiki"`, `"ascii"` or `"keyboard"` for typed searches.
 * `"hepburn"` and `"passport"` are aliases.
 * @returns The romaji, in lower case except for passport style, which is upper case.
 * @example
 * ```ts
 * import { toRomaji } from "@johnmorrisdotca/nanori/romaji";
 *
 * console.log(toRomaji("さとう"), toRomaji("さとう", "ascii"), toRomaji("ほんま", "passport"));
 * console.log(toRomaji(["い", "のうえ"]), toRomaji("じゅんいち"));
 * ```
 */
export function toRomaji(kana: string | readonly string[], style: RomajiStyle = "hepburn"): string {
  if (style === "keyboard") return keyboardRomaji(typeof kana === "string" ? kana : kana.join(""));
  const passport = style === "passport" || style === "hepburn-passport";
  const nihon = style === "nihon-shiki";
  const kunrei = nihon || style === "kunrei";
  const vowels = kunrei ? "âîûêô" : passport || style === "ascii" ? "" : "āīūēō";
  const parts = syllables(typeof kana === "string" ? [kana] : kana, passport, kunrei, nihon);
  // a syllable an entry: reading the end of a growing string copies it each time
  const out: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    const [syl, seg] = parts[i]!;
    const [prevSyl, prevSeg] = parts[i - 1] ?? ["", -1];
    const last = out.at(-1) ?? "";
    const prev = last.slice(-1);
    // the long-sound mark always lengthens the vowel before it (サリー is Sarī); a written vowel only within one piece, and never after
    // の (せのお is Senoo: の is a particle, not part of a long vowel), nor い after i (にいがた is Niigata)
    const vowel = prev ? vowels[VOWELS.indexOf(prev)] : undefined;
    if (syl === "ー") {
      if (vowel) out[out.length - 1] = last.slice(0, -1) + vowel;
      continue;
    }
    const lastO = passport && (!parts[i + 1] || /^[\s・]/.test(parts[i + 1]![0]));
    const sameVowel = syl === prev && syl !== "i" && prevSyl !== "n" && VOWELS.includes(syl)
      && !(syl === "o" && (lastO || prevSyl === "no")) && (!passport || syl === "o" || syl === "u");
    const ou = syl === "u" && prev === "o" && prevSyl !== "n" && parts[i + 1]?.[0] !== "e";
    if ((sameVowel || ou) && seg === prevSeg && prevSyl.length > 0) {
      if (vowel) out[out.length - 1] = last.slice(0, -1) + vowel;
      continue;
    }
    if (prevSyl === "n" && syl.length > 0) {
      if (/^[aiueoy]/.test(syl) && !passport) out.push("'");
      if (passport && /^[bmp]/.test(syl)) out[out.length - 1] = `${last.slice(0, -1)}m`;
    }
    if (syl) out.push(syl);
  }
  const romaji = out.join("");
  return passport ? romaji.toUpperCase() : romaji;
}

/**
 * Puts the first letter in upper case (satō becomes Satō).
 *
 * @param text The text to change.
 * @returns The text with its first letter in upper case; an empty text stays empty.
 * @example
 * ```ts
 * import { capitalize, toRomaji } from "@johnmorrisdotca/nanori/romaji";
 *
 * console.log(capitalize(toRomaji("さとう")));
 * ```
 */
export const capitalize = (text: string): string => (text ? text[0]!.toUpperCase() + text.slice(1) : text);

const BACK: Array<[string, string]> = [];
for (const [kana, roma] of Object.entries(BASE)) if (!"ぁぃぅぇぉゃゅょゎゐゑをぢづ".includes(kana)) BACK.push([roma, kana]);
for (const ch of "きぎにひびぴみり") for (const [small, vowel] of Object.entries(SMALL_Y)) BACK.push([BASE[ch]!.slice(0, -1) + "y" + vowel, ch + small]);
for (const [ch, head] of Object.entries(Y_SOUNDS)) if (ch !== "ぢ") for (const [small, vowel] of Object.entries(SMALL_Y)) BACK.push([head + vowel, ch + small]);
BACK.push(["fa", "ふぁ"], ["fi", "ふぃ"], ["fe", "ふぇ"], ["fo", "ふぉ"], ["thi", "てぃ"], ["di", "でぃ"], ["twu", "とぅ"], ["tsa", "つぁ"], ["tsi", "つぃ"], ["tse", "つぇ"], ["tso", "つぉ"], ["va", "ゔぁ"], ["vi", "ゔぃ"], ["ve", "ゔぇ"], ["vo", "ゔぉ"], ["we", "うぇ"], ["wi", "うぃ"], ["wo", "を"], ["che", "ちぇ"], ["she", "しぇ"], ["je", "じぇ"], ["si", "し"], ["ti", "ち"], ["tu", "つ"], ["hu", "ふ"], ["zi", "じ"], ["sya", "しゃ"], ["syu", "しゅ"], ["syo", "しょ"], ["tya", "ちゃ"], ["tyu", "ちゅ"], ["tyo", "ちょ"], ["zya", "じゃ"], ["zyu", "じゅ"], ["zyo", "じょ"], ["jya", "じゃ"], ["jyu", "じゅ"], ["jyo", "じょ"]);
BACK.sort((a, b) => b[0].length - a[0].length);
const UNMACRON: Record<string, string> = { ā: "aa", ī: "ii", ū: "uu", ē: "ee", ō: "ou", â: "aa", î: "ii", û: "uu", ê: "ee", ô: "ou" };

/**
 * Romaji to hiragana: Hepburn with or without long-vowel marks, and the common typed forms (si, ti, tu, zya). In a name these are
 * Kunrei spellings (tu is つ); the sounds てぃ and とぅ are typed "thi" and "twu", as input methods take them. ō becomes おう; write "oo" for おお.
 *
 * @param romaji Romaji, in any case.
 * @returns The hiragana, or null when the text is not romaji.
 * @example
 * ```ts
 * import { fromRomaji } from "@johnmorrisdotca/nanori/romaji";
 *
 * console.log(fromRomaji("Satō"), fromRomaji("Jun'ichi"), fromRomaji("hello?"));
 * ```
 */
export function fromRomaji(romaji: string): string | null {
  // a phone types ’ for the apostrophe, and a mark may be stored apart from its letter
  let text = romaji.normalize("NFC").toLowerCase().replace(/[āīūēōâîûêô]/g, (ch) => UNMACRON[ch]!).replace(/’/g, "'").replace(/[\s-]/g, "");
  let out = "";
  while (text.length) {
    if (text[0] === "'") {
      text = text.slice(1);
      continue;
    }
    if (text[0] === "n" && (text.length === 1 || !/[aiueoy]/.test(text[1]!))) {
      out += "ん";
      text = text.slice(text[1] === "'" ? 2 : 1);
      continue;
    }
    if (text[0] === "m" && /^[bmp]/.test(text[1] ?? "")) {
      out += "ん";
      text = text.slice(1);
      continue;
    }
    if (text.length > 1 && text[0] === text[1] && !"aiueon".includes(text[0]!)) {
      out += "っ";
      text = text.slice(1);
      continue;
    }
    if (text.startsWith("tch")) {
      out += "っ";
      text = text.slice(1);
      continue;
    }
    const hit = BACK.find(([roma]) => text.startsWith(roma));
    if (!hit) return null;
    out += hit[1];
    text = text.slice(hit[0].length);
  }
  return out;
}

/**
 * A loose key for matching romaji however it was typed: lower case, no long-vowel marks, ou, oo, oh and uu as one vowel, m before b, m and p as n. "Satō", "Satou", "Satoh" and "SATO" all give "sato".
 *
 * @param romaji Romaji as typed.
 * @returns The key; two spellings of one name give the same key.
 * @example
 * ```ts
 * import { romajiKey } from "@johnmorrisdotca/nanori/romaji";
 *
 * console.log(["Satō", "Satou", "Satoh", "SATO"].map(romajiKey));
 * ```
 */
export function romajiKey(romaji: string): string {
  return romaji
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z]/g, "")
    .replace(/oh(?![aiueo])/g, "o")
    .replace(/o[ou]/g, "o")
    .replace(/uu/g, "u")
    .replace(/m(?=[bmp])/g, "n");
}
