/**
 * Every name the sources give, with the same API as the main entry: all the family and given names real people carry at least twice,
 * and every jōyō and jinmeiyō kanji with its readings. Larger; import it when completeness matters more than size.
 */
import famousCore from "./data/famous-core.ts";
import famousMore from "./data/famous-more.ts";
import givenCore from "./data/given-core.ts";
import givenMore from "./data/given-more.ts";
import kanjiAll from "./data/kanji-all.ts";
import surnamesCore from "./data/surnames-core.ts";
import surnamesMore from "./data/surnames-more.ts";
import { makeApi } from "./api.ts";
import { createNanori } from "./nanori.ts";
import type { FamilyOptions, GenderOption, PeopleOptions, PersonOptions } from "./types.ts";

const full = createNanori(() => ({ surnames: [surnamesCore, surnamesMore], given: [givenCore, givenMore], kanji: [kanjiAll], famous: [famousCore, famousMore] }));
const api = makeApi(full);

/**
 * One made-up person: a real family name and a real given name that fits the gender and era, a birth date and an age. With a `seed` it gives the same person on every machine.
 *
 * @param options What to pick: `seed`, `gender`, `era`, `decade` or `born`, `region`, `rarity`, `length`, `themes`, `widen` and `today`. Every one is optional.
 * @returns A `Person`, with the name in kanji, hiragana, katakana, half-width katakana, romaji, ASCII and passport style, the gender, the birth date and the age.
 * @example
 * ```ts
 * import { person } from "@johnmorrisdotca/nanori/full";
 *
 * const p = person({ seed: "demo", today: "2026-12-07" });
 * console.log(p.name.kanji, p.name.katakana, p.name.romaji);
 * console.log(p.birthYear, p.age, p.gender);
 * ```
 */
export const person = (options?: PersonOptions) => full.person(options);
/**
 * Many made-up people. By default no full name comes twice and the women and men are half and half.
 *
 * @param options The options of `person`, and `count` (10 by default), `femaleShare` (0.5) and `unique` (true).
 * @returns An array of `count` people.
 * @example
 * ```ts
 * import { people } from "@johnmorrisdotca/nanori/full";
 *
 * const rows = people({ count: 3, seed: "fixtures", today: "2026-12-07" });
 * for (const p of rows) console.log(p.name.kanji, p.name.romaji, p.gender);
 * ```
 */
export const people = (options?: PeopleOptions) => full.people(options);
/**
 * A seeded stream of people: each call of the function it gives back returns the next person.
 *
 * @param options The options of `person`, plus an optional `random` function returning numbers in [0, 1) in place of a `seed`.
 * @returns A function that returns the next `Person`; it takes options of its own to change them for that one call.
 * @example
 * ```ts
 * import { personStream } from "@johnmorrisdotca/nanori/full";
 *
 * const next = personStream({ seed: "stream", today: "2026-12-07" });
 * console.log(next().name.kanji, next().name.kanji, next({ gender: "female" }).name.kanji);
 * ```
 */
export const personStream = (options?: Parameters<typeof full.personStream>[0]) => full.personStream(options);
/**
 * Two parents and their children, sharing one family name, with no given name twice and birth years that fit.
 *
 * @param options The options of `person`, and `children` (2 by default).
 * @returns A `Family`: the shared `family` name, the `parents` and the `children`.
 * @example
 * ```ts
 * import { family } from "@johnmorrisdotca/nanori/full";
 *
 * const f = family({ seed: "household", children: 2, today: "2026-12-07" });
 * console.log(f.family.kanji, f.parents.map((p) => p.given.kanji), f.children.map((p) => p.given.kanji));
 * ```
 */
export const family = (options?: FamilyOptions) => full.family(options);
/**
 * A family name, picked by how common it is.
 *
 * @param options `seed`, `rarity`, `length`, `themes` and `region` change the pick.
 * @returns A `NamePart` with the family name in every script and each kanji with its reading and meaning.
 * @example
 * ```ts
 * import { surname } from "@johnmorrisdotca/nanori/full";
 *
 * const s = surname({ seed: "one" });
 * console.log(s.kanji, s.hiragana, s.romaji);
 * ```
 */
export const surname = (options?: PersonOptions) => full.surname(options);
/**
 * Several different family names.
 *
 * @param options The options of `surname`, and `count` (10 by default).
 * @returns An array of `count` different family names.
 * @example
 * ```ts
 * import { surnames } from "@johnmorrisdotca/nanori/full";
 *
 * console.log(surnames({ count: 4, seed: "list" }).map((s) => s.kanji));
 * ```
 */
export const surnames = (options?: PersonOptions & { count?: number }) => full.surnames(options);
/**
 * A given name, picked by how common it is for the gender and the era.
 *
 * @param options `seed`, `gender`, `era`, `decade` or `born`, `rarity`, `length`, `themes` and `widen` change the pick.
 * @returns A `GivenName`, which also says the `gender` of the name and its `maleShare`.
 * @example
 * ```ts
 * import { givenName } from "@johnmorrisdotca/nanori/full";
 *
 * const g = givenName({ seed: "one", gender: "female", era: "showa" });
 * console.log(g.kanji, g.hiragana, g.gender);
 * ```
 */
export const givenName = (options?: PersonOptions) => full.given(options);
/**
 * Several different given names.
 *
 * @param options The options of `givenName`, and `count` (10 by default).
 * @returns An array of `count` different given names.
 * @example
 * ```ts
 * import { givenNames } from "@johnmorrisdotca/nanori/full";
 *
 * console.log(givenNames({ count: 4, seed: "list", gender: "male" }).map((g) => g.kanji));
 * ```
 */
export const givenNames = (options?: PersonOptions & { count?: number }) => full.givens(options);
/**
 * Every way of writing a name, found by its reading in kana or romaji, most common first.
 *
 * @param reading The reading, in hiragana, katakana or romaji (`"Haruto"`, `"はると"`).
 * @param options `kind` limits the answer to family names or given names.
 * @returns An array of spellings, each with its kanji, hiragana, romaji, kind, gender (given names) and the number of people who carry it. Empty when no name has that reading.
 * @example
 * ```ts
 * import { waysToWrite } from "@johnmorrisdotca/nanori/full";
 *
 * console.log(waysToWrite("Haruto", { kind: "given" }).slice(0, 5).map((s) => s.kanji));
 * ```
 */
export const waysToWrite = (reading: string, options?: { kind?: "family" | "given" }) => full.waysToWrite(reading, options);
/**
 * Every reading of a written name (林 is はやし), most common first.
 *
 * @param written The name as written, in kanji or kana.
 * @param options `kind` limits the answer to family names or given names.
 * @returns An array of spellings, one for each reading real people use for it. Empty when the name is not in the data.
 * @example
 * ```ts
 * import { readingsOf } from "@johnmorrisdotca/nanori/full";
 *
 * console.log(readingsOf("中島").map((s) => s.hiragana));
 * ```
 */
export const readingsOf = (written: string, options?: { kind?: "family" | "given" }) => full.readingsOf(written, options);
/**
 * Names whose kanji, kana, romaji or kanji meanings match the query.
 *
 * @param query A piece of a name in kanji, kana or romaji, or an English word for what its kanji mean (`"moon"`).
 * @param options `kind` and `gender` narrow the names, and `limit` caps how many come back.
 * @returns An array of names, most common first. Empty when nothing matches.
 * @example
 * ```ts
 * import { search } from "@johnmorrisdotca/nanori/full";
 *
 * console.log(search("moon", { kind: "given", limit: 5 }).map((n) => n.kanji));
 * ```
 */
export const search = (query: string, options?: { kind?: "family" | "given"; gender?: GenderOption; limit?: number }) => full.search(query, options);
/**
 * A kanji's meaning, strokes and list (jōyō, jinmeiyō or other), and the readings real names give it.
 *
 * @param char One kanji.
 * @returns An object with `char`, `meaning`, `strokes`, `list` and `nameReadings`, or null when the character is not a kanji the data holds.
 * @example
 * ```ts
 * import { kanjiInfo } from "@johnmorrisdotca/nanori/full";
 *
 * const info = kanjiInfo("翔");
 * console.log(info?.meaning, info?.strokes, info?.list);
 * console.log(kanjiInfo("A"));
 * ```
 */
export const kanjiInfo = (char: string) => full.kanjiInfo(char);
/**
 * Which list a kanji is on: "joyo" (常用漢字), "jinmeiyo" (人名用漢字) or "other". Kana count as "joyo".
 *
 * @param char One character.
 * @returns `"joyo"`, `"jinmeiyo"` or `"other"`.
 * @example
 * ```ts
 * import { kanjiList } from "@johnmorrisdotca/nanori/full";
 *
 * console.log(kanjiList("高"), kanjiList("翔"), kanjiList("髙"));
 * ```
 */
export const kanjiList = (char: string) => full.kanjiList(char);
/**
 * Splits a full name written with no space into the family name and the given name, with a confidence from 0 to 1. A reading makes it surer.
 *
 * @param name The whole name, such as `"山田太郎"`.
 * @param reading The whole name's reading in kana, if the form has one.
 * @returns The `family` and `given` parts, their readings when known, and the `confidence`; or null when the text is too short to split.
 * @example
 * ```ts
 * import { splitName } from "@johnmorrisdotca/nanori/full";
 *
 * console.log(splitName("山田太郎"));
 * console.log(splitName("山"));
 * ```
 */
export const splitName = (name: string, reading?: string) => full.splitName(name, reading);
/**
 * Rank split boundaries from written names and optional furigana, with evidence and an explicit abstention.
 *
 * @param name The full name in Japanese, with or without a space marking the boundary.
 * @param reading The caller's furigana, when known.
 * @returns Ranked candidates, the recommended boundary or null, and the reason when no boundary is recommended.
 * @example
 * ```ts
 * import { splitNameCandidates } from "@johnmorrisdotca/nanori/full";
 *
 * const analysis = splitNameCandidates("山田太郎", "やまだたろう");
 * console.log(analysis.best?.family, analysis.candidates[0]?.evidence);
 * ```
 */
export const splitNameCandidates = (name: string, reading?: string) => full.splitNameCandidates(name, reading);

/**
 * Does this furigana fit this written name? A warning only: name readings are free in Japan, so "unlikely" is never a rejection.
 *
 * @param written The name in kanji.
 * @param furigana The reading someone typed, in hiragana or katakana.
 * @param kind `"family"` or `"given"` to look only in that kind of name.
 * @returns A `verdict` ("known" when real people write the name so, "plausible" when each kanji can take its share, "unlikely" otherwise) and the `parts`, each kanji with its reading, or null when there is no split.
 * @example
 * ```ts
 * import { checkReading } from "@johnmorrisdotca/nanori/full";
 *
 * console.log(checkReading("翔太", "しょうた").verdict);
 * console.log(checkReading("翔太", "ひろし"));
 * ```
 */
export const checkReading = (written: string, furigana: string, kind?: "family" | "given") => full.checkReading(written, furigana, kind);
/**
 * Real names that are hard for forms and databases, for testing them: old kanji forms, one-kanji and four-kanji family names, 々, kana-only given names, apostrophes in romaji and more.
 *
 * @returns An array of cases, each with the `case` (what makes it hard) and the `name`.
 * @example
 * ```ts
 * import { edgeCases } from "@johnmorrisdotca/nanori/full";
 *
 * for (const { case: why, name } of edgeCases().slice(0, 4)) console.log(name.kanji, name.romaji, "-", why);
 * ```
 */
export const edgeCases = () => full.edgeCases();
/**
 * Counts of the names and kanji this entry holds.
 *
 * @returns A `Stats` object: the number of family names, given names (by gender), readings and kanji, the themes, and the share of people whose family name is held.
 * @example
 * ```ts
 * import { stats } from "@johnmorrisdotca/nanori/full";
 *
 * const s = stats();
 * console.log(s.familyNames, s.givenNames, s.themes.length);
 * ```
 */
export const stats = () => full.stats();
/**
 * Checks a given name's characters against the law on names (戸籍法施行規則 article 60): jōyō and jinmeiyō kanji, kana, ー and the repeat marks. Family names are not limited this way.
 *
 * @param text The given name as typed.
 * @returns `ok`, and a `problems` list naming each character that is not allowed and why.
 * @example
 * ```ts
 * import { checkGivenName } from "@johnmorrisdotca/nanori/full";
 *
 * console.log(checkGivenName("太郎"));
 * console.log(checkGivenName("髙子"));
 * ```
 */
export const checkGivenName = (text: string) => api.checkGivenName(text);
/**
 * A faker-style person API (`firstName`, `lastName`, `fullName`, `sex`), seeded, with real Japanese names, to use in place of faker's ja locale.
 *
 * @param options The options of `person`, `random` (a function returning numbers in [0, 1), in place of `seed`), and `script`: `"kanji"` (default), `"hiragana"`, `"katakana"`, `"romaji"` or `"ascii"`.
 * @returns An object with the functions `firstName`, `lastName`, `fullName`, `sex` and `person`.
 * @example
 * ```ts
 * import { fakerPerson } from "@johnmorrisdotca/nanori/full";
 *
 * const fake = fakerPerson({ seed: 42 });
 * console.log(fake.lastName(), fake.firstName("female"), fake.fullName({ sex: "male" }));
 * ```
 */
export const fakerPerson = (options?: Parameters<typeof api.fakerPerson>[0]) => api.fakerPerson(options);
/**
 * `nihon-name-generator`'s `generateSurnames`, kept so this package can stand in for it (and without its cap of 10).
 *
 * @param options `count`, `kanjiCount`, `tag` and `seed`.
 * @returns An array of family names in that package's shape: `kanji`, `reading`, `romaji`, `meaning`, `kanjiCount` and `tags`.
 * @example
 * ```ts
 * import { generateSurnames } from "@johnmorrisdotca/nanori/full";
 *
 * console.log(generateSurnames({ count: 2, seed: 1 }).map((n) => [n.kanji, n.romaji]));
 * ```
 */
export const generateSurnames = (options?: Parameters<typeof api.generateSurnames>[0]) => api.generateSurnames(options);
/**
 * `nihon-name-generator`'s `generateGivenNames`, kept so this package can stand in for it.
 *
 * @param options `count`, `gender`, `kanjiCount`, `tag` and `seed`.
 * @returns An array of given names in that package's shape, with the `gender` of each.
 * @example
 * ```ts
 * import { generateGivenNames } from "@johnmorrisdotca/nanori/full";
 *
 * console.log(generateGivenNames({ count: 2, gender: "female", seed: 1 }).map((n) => [n.kanji, n.romaji]));
 * ```
 */
export const generateGivenNames = (options?: Parameters<typeof api.generateGivenNames>[0]) => api.generateGivenNames(options);
/**
 * `nihon-name-generator`'s `generateFullNames`, kept so this package can stand in for it.
 *
 * @param options `count`, `gender`, `tag` and `seed`.
 * @returns An array of full names in that package's shape: the whole name, its `surname` and `givenName`, the tags and the gender.
 * @example
 * ```ts
 * import { generateFullNames } from "@johnmorrisdotca/nanori/full";
 *
 * console.log(generateFullNames({ count: 2, seed: 1 }).map((n) => n.romaji));
 * ```
 */
export const generateFullNames = (options?: Parameters<typeof api.generateFullNames>[0]) => api.generateFullNames(options);
/**
 * `nihon-name-generator`'s `searchNames`, kept so this package can stand in for it.
 *
 * @param query A piece of a name in kanji, kana or romaji, or a word for what its kanji mean.
 * @param options `type` (`"surname"`, `"given"` or `"all"`) and `gender`.
 * @returns An array of names in that package's shape, each with its `type`. Empty when nothing matches.
 * @example
 * ```ts
 * import { searchNames } from "@johnmorrisdotca/nanori/full";
 *
 * console.log(searchNames("sakura", { type: "given" }).slice(0, 3).map((n) => n.kanji));
 * ```
 */
export const searchNames = (query: string, options?: Parameters<typeof api.searchNames>[1]) => api.searchNames(query, options);
/**
 * `nihon-name-generator`'s `getAvailableTags`: the themes a name can have, which `themes` and `tag` take.
 *
 * @returns An array of the 20 theme names.
 * @example
 * ```ts
 * import { getAvailableTags } from "@johnmorrisdotca/nanori/full";
 *
 * console.log(getAvailableTags().join(", "));
 * ```
 */
export const getAvailableTags = () => api.getAvailableTags();
/**
 * `nihon-name-generator`'s `getStats`: counts of the names this entry holds.
 *
 * @returns An object with `surnames`, `maleNames`, `femaleNames`, `unisexNames`, `totalNames` and `availableTags`.
 * @example
 * ```ts
 * import { getStats } from "@johnmorrisdotca/nanori/full";
 *
 * const s = getStats();
 * console.log(s.surnames, s.totalNames);
 * ```
 */
export const getStats = () => api.getStats();

export { sameName, toStandardForms } from "./api.ts";
export { compareReadings, gojuonKey, isHiragana, isKana, isKanjiChar, isKatakana, normalizeKana, normalizeWidth, sortByReading, toHalfWidthKatakana, toHiragana, toKatakana } from "./kana.ts";
export { capitalize, fromRomaji, romajiKey, toRomaji, type RomajiStyle } from "./romaji.ts";
export { formatName, ruby, toCSV, toJSON, toRows, toSQL, type FormatOptions, type Honorific, type PersonRow, type Script } from "./format.ts";
export { createRandom } from "./random.ts";
export { DATASET_VERSION } from "./data/version.ts";
export { ERAS, REGIONS } from "./nanori.ts";
export type * from "./types.ts";
