/**
 * The same API as the main entry over every name the sources give: all the family and given names real people carry at least twice,
 * and every jōyō and jinmeiyō kanji with its readings. Larger; import it when completeness matters more than size.
 */
import givenCore from "./data/given-core.ts";
import givenMore from "./data/given-more.ts";
import kanjiAll from "./data/kanji-all.ts";
import surnamesCore from "./data/surnames-core.ts";
import surnamesMore from "./data/surnames-more.ts";
import { makeApi } from "./api.ts";
import { createNanori } from "./nanori.ts";

const full = createNanori(() => ({ surnames: [surnamesCore, surnamesMore], given: [givenCore, givenMore], kanji: [kanjiAll] }));
const api = makeApi(full);

export const { person, people, personStream, family, surname, surnames, waysToWrite, readingsOf, search, kanjiInfo, kanjiList, splitName, checkReading, edgeCases, stats } = full;
export const givenName = full.given;
export const givenNames = full.givens;
export const { checkGivenName, fakerPerson, generateSurnames, generateGivenNames, generateFullNames, searchNames, getAvailableTags, getStats } = api;
export { sameName, toStandardForms } from "./api.ts";
export { compareReadings, gojuonKey, isHiragana, isKana, isKanjiChar, isKatakana, normalizeWidth, sortByReading, toHalfWidthKatakana, toHiragana, toKatakana } from "./kana.ts";
export { capitalize, fromRomaji, romajiKey, toRomaji, type RomajiStyle } from "./romaji.ts";
export { formatName, ruby, toCSV, toJSON, toRows, toSQL, type FormatOptions, type Honorific, type PersonRow, type Script } from "./format.ts";
export { createRandom } from "./random.ts";
export { ERAS, REGIONS } from "./nanori.ts";
export type * from "./types.ts";
