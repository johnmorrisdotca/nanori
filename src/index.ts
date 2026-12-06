/**
 * Realistic Japanese people from real names, weighted by how common each name is: kanji, kana, romaji, gender, era, birth date and
 * name-handling helpers. This entry holds the core data (the most common names). `/full` holds every name the sources give.
 */
import givenCore from "./data/given-core.ts";
import kanjiCore from "./data/kanji-core.ts";
import surnamesCore from "./data/surnames-core.ts";
import { makeApi } from "./api.ts";
import { createNanori } from "./nanori.ts";
import type { FamilyOptions, GenderOption, PeopleOptions, PersonOptions } from "./types.ts";

const core = /* @__PURE__ */ createNanori(() => ({ surnames: [surnamesCore], given: [givenCore], kanji: [kanjiCore] }));
const legacy = /* @__PURE__ */ makeApi(core);

/** One made-up person: a real family name, a real given name that fits the gender and era, a birth date and an age. `person()` just works. */
export const person = (options?: PersonOptions) => core.person(options);
/** Many made-up people, by default never the same full name twice, half women and half men. */
export const people = (options?: PeopleOptions) => core.people(options);
/** A seeded stream of people: each call gives the next. */
export const personStream = (options?: PersonOptions) => core.personStream(options);
/** Two parents and their children, sharing one family name, with no given name twice and birth years that fit. */
export const family = (options?: FamilyOptions) => core.family(options);
/** A family name, picked by how common it is. */
export const surname = (options?: PersonOptions) => core.surname(options);
/** Several different family names. */
export const surnames = (options?: PersonOptions & { count?: number }) => core.surnames(options);
/** A given name, picked by how common it is for the gender and era. */
export const givenName = (options?: PersonOptions) => core.given(options);
/** Several different given names. */
export const givenNames = (options?: PersonOptions & { count?: number }) => core.givens(options);
/** Every way of writing a name, by its reading in kana or romaji ("Haruto", "はると"), most common first. */
export const waysToWrite = (reading: string, options?: { kind?: "family" | "given" }) => core.waysToWrite(reading, options);
/** Every reading of a written name (林 → はやし, りん…), most common first. */
export const readingsOf = (written: string, options?: { kind?: "family" | "given" }) => core.readingsOf(written, options);
/** Names whose kanji, kana, romaji or kanji meanings match the query. */
export const search = (query: string, options?: { kind?: "family" | "given"; gender?: GenderOption; limit?: number }) => core.search(query, options);
/** A kanji's meaning, strokes, list (jōyō, jinmeiyō or other) and the readings real names give it. */
export const kanjiInfo = (char: string) => core.kanjiInfo(char);
/** Which list a kanji is on: "joyo" (常用漢字), "jinmeiyo" (人名用漢字) or "other". Kana count as "joyo". */
export const kanjiList = (char: string) => core.kanjiList(char);
/** Splits a full name with no space into family and given name, with a confidence from 0 to 1. A reading makes it surer. */
export const splitName = (full: string, reading?: string) => core.splitName(full, reading);
/** Does this furigana fit this written name? "known", "plausible" or "unlikely" (a warning only: name readings are free in Japan). */
export const checkReading = (written: string, furigana: string, kind?: "family" | "given") => core.checkReading(written, furigana, kind);
/** Real names that are hard for forms and databases, for testing them. */
export const edgeCases = () => core.edgeCases();
/** Counts of the names and kanji this entry holds. */
export const stats = () => core.stats();
/** Checks a given name's characters against the law on names: jōyō and jinmeiyō kanji, kana, ー and repeat marks. */
export const checkGivenName = (text: string) => legacy.checkGivenName(text);
/** A faker-style person API (firstName, lastName, fullName, sex), seeded, with real Japanese names. */
export const fakerPerson = (options?: Parameters<typeof legacy.fakerPerson>[0]) => legacy.fakerPerson(options);
/** `nihon-name-generator`'s API, kept so this package can stand in for it. */
export const generateSurnames = (options?: Parameters<typeof legacy.generateSurnames>[0]) => legacy.generateSurnames(options);
/** `nihon-name-generator`'s API. */
export const generateGivenNames = (options?: Parameters<typeof legacy.generateGivenNames>[0]) => legacy.generateGivenNames(options);
/** `nihon-name-generator`'s API. */
export const generateFullNames = (options?: Parameters<typeof legacy.generateFullNames>[0]) => legacy.generateFullNames(options);
/** `nihon-name-generator`'s API. */
export const searchNames = (query: string, options?: Parameters<typeof legacy.searchNames>[1]) => legacy.searchNames(query, options);
/** `nihon-name-generator`'s API. */
export const getAvailableTags = () => legacy.getAvailableTags();
/** `nihon-name-generator`'s API. */
export const getStats = () => legacy.getStats();

export { sameName, toStandardForms } from "./api.ts";
export { compareReadings, gojuonKey, isHiragana, isKana, isKanjiChar, isKatakana, normalizeWidth, sortByReading, toHalfWidthKatakana, toHiragana, toKatakana } from "./kana.ts";
export { capitalize, fromRomaji, romajiKey, toRomaji, type RomajiStyle } from "./romaji.ts";
export { formatName, ruby, toCSV, toJSON, toRows, toSQL, type FormatOptions, type Honorific, type PersonRow, type Script } from "./format.ts";
export { createRandom } from "./random.ts";
export { ERAS, REGIONS } from "./nanori.ts";
export type * from "./types.ts";
