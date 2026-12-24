/**
 * Every family and given name in JMnedict, by reading: for "every way to write Haruto" beyond the names in the main data, and to check a
 * name is a known one. JMnedict has no counts, so nothing here is weighted and nothing here is generated.
 *
 * The data is JMnedict, the property of the Electronic Dictionary Research and Development Group, used under CC BY-SA 4.0 and the
 * Group's licence (https://www.edrdg.org/edrdg/licence.html). A page that shows it must say so; `JMNEDICT_CREDIT` is the line to show.
 */
import table from "./data/jmnedict.ts";
import { isKana, normalizeKana, normalizeWidth } from "./kana.ts";
import { fromRomaji, romajiKey, toRomaji } from "./romaji.ts";
import { withoutSelectors } from "./selectors.ts";

/**
 * The credit line to show beside anything taken from this entry. JMnedict is CC BY-SA 4.0 and the Group's licence asks for it.
 *
 * @example
 * ```ts
 * import { JMNEDICT_CREDIT } from "@johnmorrisdotca/nanori/jmnedict";
 *
 * console.log(JMNEDICT_CREDIT);
 * ```
 */
export const JMNEDICT_CREDIT = "Names from JMnedict, the property of the Electronic Dictionary Research and Development Group, used under CC BY-SA 4.0 and the Group's licence (https://www.edrdg.org/edrdg/licence.html).";

/**
 * What JMnedict says a name is: a family name, a male or female given name, or a given name of either.
 *
 * @example
 * ```ts
 * import type { DictionaryKind } from "@johnmorrisdotca/nanori/jmnedict";
 *
 * const kinds: DictionaryKind[] = ["family", "male", "female", "given"];
 * console.log(kinds);
 * ```
 */
export type DictionaryKind = "family" | "male" | "female" | "given";

/**
 * One spelling of a name in JMnedict, with its reading, its romaji and its kind.
 *
 * @example
 * ```ts
 * import { dictionaryWaysToWrite, type DictionaryName } from "@johnmorrisdotca/nanori/jmnedict";
 *
 * const first: DictionaryName | undefined = dictionaryWaysToWrite("Haruto")[0];
 * console.log(first?.kanji, first?.kind);
 * ```
 */
export interface DictionaryName {
  kanji: string;
  hiragana: string;
  romaji: string;
  kind: DictionaryKind;
}

const KINDS: DictionaryKind[] = ["family", "male", "female", "given"];
let rows: Map<string, string[][]> | null = null;
const equivalents = new Map<string, string[]>();
const byReading = () => {
  if (rows) return rows;
  rows = new Map();
  for (const line of table.split("\n")) {
    const [reading, ...kinds] = line.split("|");
    if (!reading) continue;
    rows.set(reading, kinds.map((k) => (k ? k.split(",") : [])));
    if (/[ゝゞヽヾ]/u.test(reading)) {
      const key = normalizeKana(reading);
      const forms = equivalents.get(key) ?? [];
      forms.push(reading);
      equivalents.set(key, forms);
    }
  }
  return rows;
};
let byWritten: Map<string, Array<[string, number]>> | null = null;

const make = (reading: string, kanji: string, kind: number): DictionaryName => ({ kanji, hiragana: reading, romaji: toRomaji(reading), kind: KINDS[kind]! });

/**
 * Every spelling JMnedict gives for a reading in kana or romaji, beyond the names in the main data. JMnedict has no counts, so nothing here is ranked.
 *
 * @param reading The reading, in kana or romaji (`"Haruto"`, `"はると"`).
 * @param options `kind` limits the answer to one kind of name.
 * @returns An array of spellings; empty when JMnedict has none.
 * @example
 * ```ts
 * import { dictionaryWaysToWrite } from "@johnmorrisdotca/nanori/jmnedict";
 *
 * const found = dictionaryWaysToWrite("Haruto", { kind: "male" });
 * console.log(found.length > 10, found[0]?.hiragana);
 * ```
 */
export function dictionaryWaysToWrite(reading: string, options: { kind?: DictionaryKind } = {}): DictionaryName[] {
  const text = normalizeWidth(reading).trim();
  const plain = normalizeKana(text.replace(/\s/g, ""));
  const kana = isKana(plain) ? plain : fromRomaji(text);
  const rows = byReading();
  const readings = kana ? [...(rows.has(kana) ? [kana] : []), ...(equivalents.get(kana) ?? [])] : [];
  if (!isKana(plain) && readings.length === 0) {
    const key = romajiKey(text);
    if (key) for (const r of rows.keys()) if (romajiKey(toRomaji(r, "ascii")) === key) readings.push(r);
  }
  const out: DictionaryName[] = [];
  for (const r of readings)
    byReading().get(r)!.forEach((list, kind) => {
      if (!options.kind || KINDS[kind] === options.kind) for (const kanji of list) out.push(make(r, kanji, kind));
    });
  return out;
}

/**
 * Every reading JMnedict gives for a written name (林 is はやし, りん and more).
 *
 * @param written The name as written.
 * @param options `kind` limits the answer to one kind of name.
 * @returns An array of spellings, one for each reading; empty when JMnedict has none.
 * @example
 * ```ts
 * import { dictionaryReadings } from "@johnmorrisdotca/nanori/jmnedict";
 *
 * console.log(dictionaryReadings("林").map((n) => n.hiragana).slice(0, 4));
 * ```
 */
export function dictionaryReadings(written: string, options: { kind?: DictionaryKind } = {}): DictionaryName[] {
  if (!byWritten) {
    byWritten = new Map();
    for (const [reading, kinds] of byReading())
      kinds.forEach((list, kind) => {
        for (const kanji of list) {
          if (!byWritten!.has(kanji)) byWritten!.set(kanji, []);
          byWritten!.get(kanji)!.push([reading, kind]);
        }
      });
  }
  // as typed first: a few spellings are written in full-width letters
  const typed = written.trim();
  const name = byWritten.has(typed) ? typed : withoutSelectors(normalizeWidth(typed));
  return (byWritten.get(name) ?? []).filter(([, kind]) => !options.kind || KINDS[kind] === options.kind).map(([r, kind]) => make(r, name, kind));
}

/**
 * True when JMnedict has this written name, with this reading when one is given.
 *
 * @param written The name as written.
 * @param reading The reading in kana, if the form has one.
 * @returns True when it is a known name, false when it is not.
 * @example
 * ```ts
 * import { isDictionaryName } from "@johnmorrisdotca/nanori/jmnedict";
 *
 * console.log(isDictionaryName("林"), isDictionaryName("林", "はやし"), isDictionaryName("林", "ひろし"));
 * ```
 */
export function isDictionaryName(written: string, reading?: string): boolean {
  const found = dictionaryReadings(written);
  if (reading === undefined) return found.length > 0;
  const kana = normalizeKana(reading.replace(/\s/g, ""));
  return found.some((n) => normalizeKana(n.hiragana) === kana);
}

/**
 * How many readings and spellings the dictionary holds.
 *
 * @returns The number of `readings` and of `spellings`.
 * @example
 * ```ts
 * import { dictionaryStats } from "@johnmorrisdotca/nanori/jmnedict";
 *
 * const s = dictionaryStats();
 * console.log(s.readings, s.spellings);
 * ```
 */
export function dictionaryStats(): { readings: number; spellings: number } {
  let spellings = 0;
  for (const kinds of byReading().values()) for (const list of kinds) spellings += list.length;
  return { readings: byReading().size, spellings };
}
