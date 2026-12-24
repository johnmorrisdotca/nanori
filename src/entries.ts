/** The rows of a data set, how they are read from text, and how a written name is compared. */
import { VARIANTS } from "./data/lists.ts";
import { normalizeWidth } from "./kana.ts";
import { withoutSelectors } from "./selectors.ts";
import type { KanjiList, NamePart } from "./types.ts";

/** The text tables a data set is made of (see scripts/build-data.mjs for their lines). */
export interface DataSources {
  surnames: string[];
  given: string[];
  kanji: string[];
  /** The hashes of the written full names of famous living people (see nameHash), packed as scripts/build-data.mjs writes them. */
  famous?: string[];
}

export type LegacyPick = { legacy?: boolean };

export interface Entry {
  kind: "family" | "given";
  kanji: string;
  pieces: string[] | null;
  kana: string;
  count: number;
  m: number;
  f: number;
  decades: number[];
  regions: number[];
  themes: number;
  /** Whom Wikidata's item for this given name says it is for: 1 male, 0 female, 0.5 both, -1 not known. */
  item: number;
  /** The bearers by decade, counting only the decades the name belongs to (see eraFit). */
  fit?: number[];
}

/** One data set, parsed. */
export interface Data {
  surnames: Entry[];
  given: Entry[];
  kanji: Map<string, KanjiRow>;
  famous: Set<number>;
}

export interface KanjiRow {
  meaning: string;
  strokes: number | null;
  list: KanjiList;
  readings: Array<[string, number]>;
  kun: string[];
}

export const num = (s: string | undefined) => (s ? parseInt(s, 36) : 0);
export const list = (s: string | undefined, length: number) => {
  const out = new Array<number>(length).fill(0);
  (s ?? "").split(",").forEach((v, i) => {
    if (i < length) out[i] = num(v);
  });
  return out;
};
export const themeBits = (s: string | undefined) => [...(s ?? "")].reduce((bits, ch) => bits | (1 << parseInt(ch, 36)), 0);

/** Name objects are shared between the people that carry them, so they are frozen: copy one before changing it. */
export function freeze<T extends NamePart>(part: T): T {
  part.parts.forEach(Object.freeze);
  Object.freeze(part.parts);
  Object.freeze(part.themes);
  return Object.freeze(part);
}

export const VARIANT_OF = new Map<string, string>();
for (let i = 0, chars = [...VARIANTS]; i + 1 < chars.length; i += 2) VARIANT_OF.set(chars[i]!, chars[i + 1]!);
/** A written full name as it is compared: no spaces or dots, old kanji forms as the new (髙 as 高), half-width kana as full. */
export const writtenKey = (name: string): string => [...withoutSelectors(normalizeWidth(name)).replace(/[\s・･.]/g, "")].map((ch) => VARIANT_OF.get(ch) ?? ch).join("");
/** The top 20 bits of FNV-1a over the UTF-16 code units: how the famous names are stored, so the package holds no list of real people's names. */
export const nameHash = (key: string): number => {
  let h = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 0x01000193);
  return h >>> 12;
};
const LETTERS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_";
/** The sorted hashes back from their gaps: each letter gives 5 bits, and one of the second 32 letters says more follow. */
export function unpackHashes(packed: readonly string[], into: Set<number>): Set<number> {
  for (const text of packed) {
    let last = 0;
    let gap = 0;
    for (const ch of text) {
      const d = LETTERS.indexOf(ch);
      gap = gap * 32 + (d & 31);
      if (d < 32) {
        last += gap;
        into.add(last);
        gap = 0;
      }
    }
  }
  return into;
}

export function fail(message: string): never {
  throw new RangeError(`nanori: ${message}`);
}
