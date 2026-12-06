/** Hiragana, katakana, half-width katakana, full-width letters and the order of the Japanese syllabary (gojūon). */

const HIRA_START = 0x3041;
const HIRA_END = 0x3096;
const KATA_OFFSET = 0x60;

/** Katakana to hiragana. Anything else (kanji, ー, letters) is kept as it is. */
export function toHiragana(text: string): string {
  let out = "";
  for (const ch of normalizeWidth(text)) {
    const code = ch.codePointAt(0)!;
    out += code >= 0x30a1 && code <= 0x30f6 ? String.fromCodePoint(code - KATA_OFFSET) : ch;
  }
  return out;
}

/** Hiragana to katakana. Anything else is kept as it is. */
export function toKatakana(text: string): string {
  let out = "";
  for (const ch of normalizeWidth(text)) {
    const code = ch.codePointAt(0)!;
    out += code >= HIRA_START && code <= HIRA_END ? String.fromCodePoint(code + KATA_OFFSET) : ch;
  }
  return out;
}

const HALF = "｡｢｣､･ｦｧｨｩｪｫｬｭｮｯｰｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ";
const FULL = "。「」、・ヲァィゥェォャュョッーアイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン";
const VOICED = "ガギグゲゴザジズゼゾダヂヅデドバビブベボヴ";
const VOICED_BASE = "カキクケコサシスセソタチツテトハヒフヘホウ";
const SEMI = "パピプペポ";
const SEMI_BASE = "ハヒフヘホ";

/** Any kana to half-width katakana (ｻﾄｳ), as some bank and government forms ask for. Voiced sounds take two characters (ｶﾞ). */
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
 * Half-width katakana to full width, full-width letters, digits and spaces to ordinary ones, and runs of spaces to one.
 * Kanji are never changed: old forms such as 髙 and 﨑 stay as they were typed.
 */
export function normalizeWidth(text: string): string {
  let out = "";
  const chars = [...text];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]!;
    const code = ch.codePointAt(0)!;
    const half = HALF.indexOf(ch);
    if (half >= 0) {
      const base = FULL[half]!;
      const next = chars[i + 1];
      if (next === "ﾞ" && VOICED_BASE.includes(base)) {
        out += VOICED[VOICED_BASE.indexOf(base)];
        i++;
      } else if (next === "ﾟ" && SEMI_BASE.includes(base)) {
        out += SEMI[SEMI_BASE.indexOf(base)];
        i++;
      } else out += base;
    } else if (code >= 0xff01 && code <= 0xff5e) out += String.fromCodePoint(code - 0xfee0);
    else if (ch === "　") out += " ";
    else if (ch === "ﾞ") out += "゛";
    else if (ch === "ﾟ") out += "゜";
    else out += ch;
  }
  return out.replace(/ {2,}/g, " ");
}

/** True when every character is hiragana (ー and ゝゞ count). */
export const isHiragana = (text: string): boolean => text.length > 0 && /^[ぁ-ゖゝゞー]+$/u.test(text);
/** True when every character is full-width katakana (ー and ヽヾ count). */
export const isKatakana = (text: string): boolean => text.length > 0 && /^[ァ-ヺーヽヾ]+$/u.test(text);
/** True when every character is hiragana or katakana. */
export const isKana = (text: string): boolean => text.length > 0 && /^[ぁ-ゖゝゞァ-ヺーヽヾ]+$/u.test(text);
/** True when the character is a kanji (CJK ideograph) or the repeat mark 々. */
export const isKanjiChar = (ch: string): boolean => /^[々〆一-鿿㐀-䶿豈-﫿\u{20000}-\u{3134f}]$/u.test(ch);

const SMALL = "ぁぃぅぇぉっゃゅょゎゕゖ";
const LARGE = "あいうえおつやゆよわかけ";
const VOWEL_OF: Record<string, string> = {};
for (const [vowel, row] of Object.entries({ あ: "あかさたなはまやらわがざだばぱぁゃゎ", い: "いきしちにひみりぎじぢびぴぃ", う: "うくすつぬふむゆるぐずづぶぷぅゅっゔ", え: "えけせてねへめれげぜでべぺぇ", お: "おこそとのほもよろをごぞどぼぽぉょ" }))
  for (const ch of row) VOWEL_OF[ch] = vowel;

/** The key a reading sorts by in gojūon order: plain sounds first, then voiced, then half-voiced; small kana as large; ー as the vowel before it. */
export function gojuonKey(reading: string): string {
  const hira = [...toHiragana(reading)];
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

/** Compares two readings in gojūon order, for `Array.prototype.sort`. */
export function compareReadings(a: string, b: string): number {
  const ka = gojuonKey(a);
  const kb = gojuonKey(b);
  return ka < kb ? -1 : ka > kb ? 1 : 0;
}

/** Sorts a list by reading in gojūon order (a new array). `reading` picks the reading from an item. */
export function sortByReading<T>(items: readonly T[], reading: (item: T) => string): T[] {
  return items.map((item) => [gojuonKey(reading(item)), item] as const).sort((x, y) => (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0)).map((pair) => pair[1]);
}
