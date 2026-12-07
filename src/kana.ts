/** Hiragana, katakana, half-width katakana, full-width letters and the order of the Japanese syllabary (gojūon). */

const HIRA_START = 0x3041;
const HIRA_END = 0x3096;
const KATA_OFFSET = 0x60;

/**
 * Katakana to hiragana, with the repeat marks ヽヾ as ゝゞ. Half-width katakana are made full width first. Anything else (kanji, ー, letters) is kept as it is.
 *
 * @param text The text to change.
 * @returns The text with every katakana turned into hiragana.
 * @example
 * ```ts
 * import { toHiragana } from "@johnmorrisdotca/nanori/kana";
 *
 * console.log(toHiragana("ヤマダ タロウ"), toHiragana("ﾔﾏﾀﾞ"));
 * ```
 */
export function toHiragana(text: string): string {
  let out = "";
  for (const ch of normalizeWidth(text)) {
    const code = ch.codePointAt(0)!;
    out += (code >= 0x30a1 && code <= 0x30f6) || code === 0x30fd || code === 0x30fe ? String.fromCodePoint(code - KATA_OFFSET) : ch;
  }
  return out;
}

/**
 * Hiragana to katakana, as most forms ask for フリガナ (furigana), with the repeat marks ゝゞ as ヽヾ. Anything else is kept as it is.
 *
 * @param text The text to change.
 * @returns The text with every hiragana turned into katakana.
 * @example
 * ```ts
 * import { toKatakana } from "@johnmorrisdotca/nanori/kana";
 *
 * console.log(toKatakana("やまだ たろう"));
 * ```
 */
export function toKatakana(text: string): string {
  let out = "";
  for (const ch of normalizeWidth(text)) {
    const code = ch.codePointAt(0)!;
    out += (code >= HIRA_START && code <= HIRA_END) || code === 0x309d || code === 0x309e ? String.fromCodePoint(code + KATA_OFFSET) : ch;
  }
  return out;
}

const HALF = "｡｢｣､･ｦｧｨｩｪｫｬｭｮｯｰｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ";
const FULL = "。「」、・ヲァィゥェォャュョッーアイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン";
const VOICED = "ガギグゲゴザジズゼゾダヂヅデドバビブベボヴ";
const VOICED_BASE = "カキクケコサシスセソタチツテトハヒフヘホウ";
const SEMI = "パピプペポ";
const SEMI_BASE = "ハヒフヘホ";

/**
 * Any kana to half-width katakana (ｻﾄｳ), as some bank and government forms ask for. A voiced sound takes two characters (ｶﾞ).
 *
 * @param text The kana to change.
 * @returns The text in half-width katakana.
 * @example
 * ```ts
 * import { toHalfWidthKatakana } from "@johnmorrisdotca/nanori/kana";
 *
 * console.log(toHalfWidthKatakana("さとう"), toHalfWidthKatakana("ガクセイ"));
 * ```
 */
export function toHalfWidthKatakana(text: string): string {
  let out = "";
  for (const ch of toKatakana(text)) {
    const full = FULL.indexOf(ch);
    if (full >= 0) {
      out += HALF[full];
      continue;
    }
    const voiced = VOICED.indexOf(ch);
    if (voiced >= 0) {
      out += HALF[FULL.indexOf(VOICED_BASE[voiced]!)] + "ﾞ";
      continue;
    }
    const semi = SEMI.indexOf(ch);
    if (semi >= 0) {
      out += HALF[FULL.indexOf(SEMI_BASE[semi]!)] + "ﾟ";
      continue;
    }
    out += ch === "　" ? " " : ch;
  }
  return out;
}

/**
 * Half-width katakana to full width, full-width letters, digits and spaces to ordinary ones, and runs of spaces to one. A kana followed by a
 * separate voicing mark (カ and U+3099, or カ゛) becomes one character (ガ), so the same sound always compares equal. Kanji are never
 * changed: old forms such as 髙 and 﨑 stay as they were typed.
 *
 * @param text The text a person typed.
 * @returns The text in one width.
 * @example
 * ```ts
 * import { normalizeWidth } from "@johnmorrisdotca/nanori/kana";
 *
 * console.log(normalizeWidth("ﾔﾏﾀﾞ\u3000ＡＢＣ１２"));
 * ```
 */
export function normalizeWidth(text: string): string {
  return text.replace(/[\uff01-\uff5e\uff61-\uff9f\u3000]/gu, (ch) => {
    const code = ch.charCodeAt(0);
    if (code <= 0x3000) return " ";
    if (code <= 0xff5e) return String.fromCharCode(code - 0xfee0);
    return (FULL + "゛゜")[code - 0xff61]!;
  }).replace(/ {2,}/g, " ").replace(/([ぁ-ゖゝァ-ヺヽ])([\u3099-\u309c])/gu, (pair, kana: string, mark: string) => {
    const joined = (kana + "\u3099\u309a"[(mark.charCodeAt(0) - 0x3099) % 2]).normalize("NFC");
    return joined.length === 1 ? joined : pair;
  });
}

/**
 * The repeat marks written out: ゝ repeats the kana before it, ゞ repeats it voiced (すゞき is すずき). Romaji and sorting use it.
 *
 * @param hiragana A reading in hiragana (turn katakana into hiragana first).
 * @returns The reading with every ゝ and ゞ replaced by the kana it stands for.
 * @example
 * ```ts
 * import { expandRepeats } from "@johnmorrisdotca/nanori/kana";
 *
 * console.log(expandRepeats("すゞき"), expandRepeats("いすゞ"));
 * ```
 */
export const expandRepeats = (hiragana: string): string =>
  hiragana.replace(/([ぁ-ゖ])([ゝゞ]+)/gu, (_, first: string, marks: string) => {
    const plain = first.normalize("NFD")[0]!;
    const voiced = (plain + "\u3099").normalize("NFC");
    return first + marks.replace(/./g, (mark) => mark === "ゞ" && voiced.length === 1 ? voiced : plain);
  });

/**
 * Canonical kana for matching readings: full-width hiragana, with separate voicing marks joined and repeat marks expanded.
 * Spaces and long-vowel marks are kept. Kanji are kept as typed.
 *
 * @param text A reading in hiragana, katakana or half-width katakana.
 * @returns The reading in a consistent form for conversion, sorting and lookup.
 * @example
 * ```ts
 * import { normalizeKana } from "@johnmorrisdotca/nanori/kana";
 *
 * console.log(normalizeKana("ｽヾｷ"));
 * ```
 */
export const normalizeKana = (text: string): string => expandRepeats(toHiragana(text));

/**
 * True when every character is hiragana (ー and ゝゞ count).
 *
 * @param text The text to test.
 * @returns True for a non-empty text of hiragana only.
 * @example
 * ```ts
 * import { isHiragana } from "@johnmorrisdotca/nanori/kana";
 *
 * console.log(isHiragana("やまだ"), isHiragana("ヤマダ"), isHiragana(""));
 * ```
 */
export const isHiragana = (text: string): boolean => text.length > 0 && /^[ぁ-ゖゝゞー]+$/u.test(text);
/**
 * True when every character is full-width katakana (ー and ヽヾ count).
 *
 * @param text The text to test.
 * @returns True for a non-empty text of full-width katakana only.
 * @example
 * ```ts
 * import { isKatakana } from "@johnmorrisdotca/nanori/kana";
 *
 * console.log(isKatakana("ヤマダ"), isKatakana("やまだ"), isKatakana("ﾔﾏﾀﾞ"));
 * ```
 */
export const isKatakana = (text: string): boolean => text.length > 0 && /^[ァ-ヺーヽヾ]+$/u.test(text);
/**
 * True when every character is hiragana or full-width katakana.
 *
 * @param text The text to test.
 * @returns True for a non-empty text of kana only.
 * @example
 * ```ts
 * import { isKana } from "@johnmorrisdotca/nanori/kana";
 *
 * console.log(isKana("やまだ"), isKana("山田"));
 * ```
 */
export const isKana = (text: string): boolean => text.length > 0 && /^[ぁ-ゖゝゞァ-ヺーヽヾ]+$/u.test(text);
/**
 * True when the character is a kanji (a CJK ideograph) or the repeat mark 々.
 *
 * @param ch One character.
 * @returns True for a kanji, false for kana, letters and everything else.
 * @example
 * ```ts
 * import { isKanjiChar } from "@johnmorrisdotca/nanori/kana";
 *
 * console.log(isKanjiChar("山"), isKanjiChar("々"), isKanjiChar("や"));
 * ```
 */
export const isKanjiChar = (ch: string): boolean => /^[々〆一-鿿㐀-䶿豈-﫿\u{20000}-\u{3134f}]$/u.test(ch);

const SMALL = "ぁぃぅぇぉっゃゅょゎゕゖ";
const LARGE = "あいうえおつやゆよわかけ";
const VOWEL_OF: Record<string, string> = {};
for (const [vowel, row] of Object.entries({ あ: "あかさたなはまやらわがざだばぱぁゃゎ", い: "いきしちにひみりぎじぢびぴぃ", う: "うくすつぬふむゆるぐずづぶぷぅゅっゔ", え: "えけせてねへめれげぜでべぺぇ", お: "おこそとのほもよろをごぞどぼぽぉょ" }))
  for (const ch of row) VOWEL_OF[ch] = vowel;

/**
 * The key a reading sorts by in gojūon order (あいうえお order): plain sounds first, then voiced, then half-voiced; small kana as large; ー as the vowel before it.
 *
 * @param reading A reading in hiragana or katakana.
 * @returns A string that compares in gojūon order with `<` and `>`.
 * @example
 * ```ts
 * import { gojuonKey } from "@johnmorrisdotca/nanori/kana";
 *
 * console.log(gojuonKey("かん") < gojuonKey("がん"), gojuonKey("あ") < gojuonKey("い"));
 * ```
 */
export function gojuonKey(reading: string): string {
  const hira = [...normalizeKana(reading)];
  let base = "";
  let marks = "";
  for (let i = 0; i < hira.length; i++) {
    let ch = hira[i]!;
    if (ch === "ー") ch = VOWEL_OF[hira[i - 1] ?? ""] ?? "ー";
    const small = SMALL.indexOf(ch);
    const large = small >= 0 ? LARGE[small]! : ch;
    const plain = large.normalize("NFD")[0]!;
    base += plain;
    marks += String.fromCharCode(0x30 + (large.normalize("NFD").length > 1 ? (large.normalize("NFD")[1] === "゙" ? 1 : 2) : 0)) + (small >= 0 ? "0" : "1");
  }
  return `${base}\u0000${marks}`;
}

/**
 * Compares two readings in gojūon order, for `Array.prototype.sort`.
 *
 * @param a One reading.
 * @param b The other reading.
 * @returns A negative number when `a` comes first, a positive one when `b` does, 0 when they are the same.
 * @example
 * ```ts
 * import { compareReadings } from "@johnmorrisdotca/nanori/kana";
 *
 * console.log(["わたなべ", "あべ", "さとう"].sort(compareReadings));
 * ```
 */
export function compareReadings(a: string, b: string): number {
  const ka = gojuonKey(a);
  const kb = gojuonKey(b);
  return ka < kb ? -1 : ka > kb ? 1 : 0;
}

/**
 * Sorts a list by reading in gojūon order. The list is not changed.
 *
 * @param items The things to sort.
 * @param reading A function that gives the reading of one item.
 * @returns A new array in gojūon order.
 * @example
 * ```ts
 * import { sortByReading } from "@johnmorrisdotca/nanori/kana";
 *
 * const rows = [{ kana: "わたなべ" }, { kana: "あべ" }, { kana: "さとう" }];
 * console.log(sortByReading(rows, (r) => r.kana).map((r) => r.kana));
 * ```
 */
export function sortByReading<T>(items: readonly T[], reading: (item: T) => string): T[] {
  return items.map((item) => [gojuonKey(reading(item)), item] as const).sort((x, y) => (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0)).map((pair) => pair[1]);
}
