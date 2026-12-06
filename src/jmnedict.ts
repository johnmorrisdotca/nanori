/**
 * Every family and given name in JMnedict, by reading: for "every way to write Haruto" beyond the names in the main data, and to check a
 * name is a known one. JMnedict has no counts, so nothing here is weighted and nothing here is generated.
 *
 * The data is JMnedict, the property of the Electronic Dictionary Research and Development Group, used under CC BY-SA 4.0 and the
 * Group's licence (https://www.edrdg.org/edrdg/licence.html). A page that shows it must say so; `JMNEDICT_CREDIT` is the line to show.
 */
import table from "./data/jmnedict.ts";
import { isKana, toHiragana } from "./kana.ts";
import { fromRomaji, romajiKey, toRomaji } from "./romaji.ts";

/** The credit to show beside anything taken from this entry. */
export const JMNEDICT_CREDIT = "Names from JMnedict, the property of the Electronic Dictionary Research and Development Group, used under CC BY-SA 4.0 and the Group's licence (https://www.edrdg.org/edrdg/licence.html).";

/** What JMnedict says a name is: a family name, a male or female given name, or a given name of either. */
export type DictionaryKind = "family" | "male" | "female" | "given";

/** One spelling of a name in JMnedict. */
export interface DictionaryName {
  kanji: string;
  hiragana: string;
  romaji: string;
  kind: DictionaryKind;
}

const KINDS: DictionaryKind[] = ["family", "male", "female", "given"];
let rows: Map<string, string[][]> | null = null;
const byReading = () => {
  if (rows) return rows;
  rows = new Map();
  for (const line of table.split("\n")) {
    const [reading, ...kinds] = line.split("|");
    if (reading) rows.set(reading, kinds.map((k) => (k ? k.split(",") : [])));
  }
  return rows;
};
let byWritten: Map<string, Array<[string, number]>> | null = null;

const make = (reading: string, kanji: string, kind: number): DictionaryName => ({ kanji, hiragana: reading, romaji: toRomaji(reading), kind: KINDS[kind]! });

/** Every spelling JMnedict gives for a reading in kana or romaji ("Haruto", "はると"). `kind` limits it. */
export function dictionaryWaysToWrite(reading: string, options: { kind?: DictionaryKind } = {}): DictionaryName[] {
  const text = reading.trim();
  const kana = isKana(text) ? toHiragana(text) : fromRomaji(text);
  const readings = kana && byReading().has(kana) ? [kana] : [...byReading().keys()].filter((r) => romajiKey(toRomaji(r, "ascii")) === romajiKey(text));
  const out: DictionaryName[] = [];
  for (const r of readings)
    byReading().get(r)!.forEach((list, kind) => {
      if (!options.kind || KINDS[kind] === options.kind) for (const kanji of list) out.push(make(r, kanji, kind));
    });
  return out;
}

/** Every reading JMnedict gives for a written name (林 → はやし, りん…). */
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
  return (byWritten.get(written.trim()) ?? []).filter(([, kind]) => !options.kind || KINDS[kind] === options.kind).map(([r, kind]) => make(r, written.trim(), kind));
}

/** True when JMnedict has this written name, with this reading when one is given. */
export function isDictionaryName(written: string, reading?: string): boolean {
  const found = dictionaryReadings(written);
  return reading === undefined ? found.length > 0 : found.some((n) => n.hiragana === toHiragana(reading.replace(/\s/g, "")));
}

/** How many readings and spellings the dictionary holds. */
export function dictionaryStats(): { readings: number; spellings: number } {
  let spellings = 0;
  for (const kinds of byReading().values()) for (const list of kinds) spellings += list.length;
  return { readings: byReading().size, spellings };
}
