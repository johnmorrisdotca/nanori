/** The public types. Every option is optional: `person()` with nothing works. */
import type { THEME_KEYS } from "./data/lists.ts";

/**
 * A person's gender as the source records it.
 *
 * @example
 * ```ts
 * import type { Gender } from "@johnmorrisdotca/nanori";
 *
 * const genders: Gender[] = ["female", "male"];
 * console.log(genders);
 * ```
 */
export type Gender = "male" | "female";

/**
 * Which given names to pick from. "unisex" is a name borne by both, at least one in five of the less common sex.
 *
 * @example
 * ```ts
 * import type { GenderOption } from "@johnmorrisdotca/nanori";
 *
 * const choices: GenderOption[] = ["any", "female", "male", "unisex"];
 * console.log(choices);
 * ```
 */
export type GenderOption = Gender | "unisex" | "any";

/**
 * An era of the Japanese calendar: Meiji 1868-10-23 to 1912-07-30, Taishō to 1926-12-25, Shōwa to 1989-01-07, Heisei 1989-01-08 to 2019-04-30, Reiwa from 2019-05-01 (`ERAS`).
 *
 * @example
 * ```ts
 * import { person, type Era } from "@johnmorrisdotca/nanori";
 *
 * const era: Era = "showa";
 * console.log(person({ seed: "e", era }).birthYear);
 * ```
 */
export type Era = "meiji" | "taisho" | "showa" | "heisei" | "reiwa";

/**
 * How common the names are. "common" follows how often real people carry them (a realistic class list); "mixed" flattens it; "rare" picks only the less common names, evenly.
 *
 * @example
 * ```ts
 * import { surnames, type Rarity } from "@johnmorrisdotca/nanori";
 *
 * const rarity: Rarity = "rare";
 * console.log(surnames({ count: 3, seed: "r", rarity }).map((s) => s.kanji));
 * ```
 */
export type Rarity = "common" | "mixed" | "rare";

/**
 * A region of Japan, for family names typical of it (from where the source's people were born).
 *
 * @example
 * ```ts
 * import { surnames, type Region } from "@johnmorrisdotca/nanori";
 *
 * const region: Region = "okinawa";
 * console.log(surnames({ count: 3, seed: "r", region }).map((s) => s.kanji));
 * ```
 */
export type Region = "hokkaido" | "tohoku" | "kanto" | "chubu" | "kansai" | "chugoku" | "shikoku" | "kyushu" | "okinawa";

/**
 * A theme of meaning, decided by checked lists of the kanji that mean it in a name: sea, water, sky, seasons, flowers, plants, light, colours, virtue, wisdom, strength, peace, beauty, joy, animals, land, treasure, arts, numbers and birth-order.
 * A family name never has virtue, wisdom, strength, peace, beauty or joy; in a full name those six ask only about the given name. Asking `surname` or `surnames` for only those six throws a `RangeError`.
 * 徳、知恵、強さ、平和、美しさ、喜びのテーマは下の名前だけに付きます。フルネームを作るときにこの6つを指定すると、下の名前だけが条件になります。`surname` や `surnames` にこの6つだけを指定すると `RangeError` になります。
 *
 * @example
 * ```ts
 * import { givenNames, type Theme } from "@johnmorrisdotca/nanori";
 *
 * const themes: Theme[] = ["sea"];
 * console.log(givenNames({ count: 3, seed: "t", themes }).map((g) => g.kanji));
 * ```
 */
export type Theme = (typeof THEME_KEYS)[number];

/**
 * Which list of kanji a kanji is on: 常用漢字 (jōyō, everyday use), 人名用漢字 (jinmeiyō, allowed in names), or neither.
 *
 * @example
 * ```ts
 * import { kanjiList, type KanjiList } from "@johnmorrisdotca/nanori";
 *
 * const list: KanjiList = kanjiList("翔");
 * console.log(list);
 * ```
 */
export type KanjiList = "joyo" | "jinmeiyo" | "other";

/**
 * One character of a name and how it is read in this name.
 *
 * @example
 * ```ts
 * import { surname, type KanjiPart } from "@johnmorrisdotca/nanori";
 *
 * const part: KanjiPart = surname({ seed: "k" }).parts[0]!;
 * console.log(part.char, part.reading, part.strokes);
 * ```
 */
export interface KanjiPart {
  /** The character as written (a kanji, 々, or kana). */
  char: string;
  /** The kana this character takes in this name, or null when the name is read as a whole (熟字訓 jukujikun, 明日香 あすか) or the split is not known. */
  reading: string | null;
  /** A short English meaning (from Unihan), empty for kana and for kanji with none. */
  meaning: string;
  /** The stroke count, or null when not known. */
  strokes: number | null;
  /** The official list the character is on. Kana count as "joyo" (always allowed). */
  list: KanjiList;
}

/**
 * A family name or a given name, written every way a form or a database may need.
 *
 * @example
 * ```ts
 * import { surname, type NamePart } from "@johnmorrisdotca/nanori";
 *
 * const name: NamePart = surname({ seed: "n" });
 * console.log(name.kanji, name.katakana, name.halfWidthKatakana, name.romaji, name.passport);
 * ```
 */
export interface NamePart {
  /** "family" or "given". */
  kind: "family" | "given";
  /** As written, usually in kanji (佐藤). */
  kanji: string;
  /** The reading in hiragana (さとう). */
  hiragana: string;
  /** The reading in katakana (サトウ), as most forms ask for フリガナ (furigana). */
  katakana: string;
  /** The reading in half-width katakana (ｻﾄｳ), as some bank and older systems ask for. */
  halfWidthKatakana: string;
  /** Hepburn romaji with long-vowel marks, capitalised (Satō). */
  romaji: string;
  /** Hepburn romaji without marks (Sato). */
  ascii: string;
  /** As a Japanese passport writes it: upper case, long vowels dropped, m before b, m, p (SATO, HOMMA). */
  passport: string;
  /** Each character with its reading and meaning. */
  parts: KanjiPart[];
  /** Themes of meaning found in its kanji. */
  themes: Theme[];
  /** How many people in the source data carry this name with this reading: the weight it is picked by. */
  count: number;
}

/**
 * A given name, with who carries it.
 *
 * @example
 * ```ts
 * import { givenName, type GivenName } from "@johnmorrisdotca/nanori";
 *
 * const name: GivenName = givenName({ seed: "g" });
 * console.log(name.kanji, name.gender, name.maleShare);
 * ```
 */
export interface GivenName extends NamePart {
  kind: "given";
  /** "male" or "female" when at least four in five of its bearers are; otherwise "unisex". */
  gender: Gender | "unisex";
  /** The share of its bearers that are male, 0 to 1. */
  maleShare: number;
}

/**
 * A whole name in each script, family name first (Japanese order), with a space between the two names.
 *
 * @example
 * ```ts
 * import { person, type FullName } from "@johnmorrisdotca/nanori";
 *
 * const name: FullName = person({ seed: "f" }).name;
 * console.log(name.kanji, name.romaji);
 * ```
 */
export interface FullName {
  kanji: string;
  hiragana: string;
  katakana: string;
  halfWidthKatakana: string;
  romaji: string;
  ascii: string;
  passport: string;
}

/**
 * A made-up person: a real family name and a real given name put together, with a birth date that fits the given name's era.
 *
 * @example
 * ```ts
 * import { person, type Person } from "@johnmorrisdotca/nanori";
 *
 * const p: Person = person({ seed: "p", today: "2026-12-07" });
 * console.log(p.family.kanji, p.given.kanji, p.birthDate, p.age);
 * ```
 */
export interface Person {
  /** The family name (姓, sei). */
  family: NamePart;
  /** The given name (名, mei). */
  given: GivenName;
  /** The person's gender. */
  gender: Gender;
  /** The whole name in Japanese order (family first), in each script, with a space between the two names. */
  name: FullName;
  /** Birth date as YYYY-MM-DD. */
  birthDate: string;
  /** Birth year. */
  birthYear: number;
  /** Age in whole years on `today` (the option; the current date by default). */
  age: number;
  /** The region chosen for the family name, when one was asked for. */
  region?: Region;
}

/**
 * Options every generator takes: the seed, the rarity, the length and the themes.
 *
 * @example
 * ```ts
 * import { surnames, type PickOptions } from "@johnmorrisdotca/nanori";
 *
 * const options: PickOptions = { seed: "o", length: 1 };
 * console.log(surnames({ count: 3, ...options }).map((s) => s.kanji));
 * ```
 */
export interface PickOptions {
  /** A seed: the same seed gives the same names on every machine. Without one the results differ each time. */
  seed?: string | number;
  /** How common the names are. Default "common". */
  rarity?: Rarity;
  /** Only names with this many characters (1 to 5). */
  length?: number;
  /** Only names with one of these themes. */
  themes?: Theme[];
}

/**
 * Options for given names and people: the gender, the era or decade or years of birth, the region, the date ages count to, and whether to widen thin years.
 *
 * @example
 * ```ts
 * import { person, type PersonOptions } from "@johnmorrisdotca/nanori";
 *
 * const options: PersonOptions = { seed: "o", gender: "male", decade: 1980, today: "2026-12-07" };
 * console.log(person(options).birthYear);
 * ```
 */
export interface PersonOptions extends PickOptions {
  /** Which given names. Default "any" (half male, half female for people). */
  gender?: GenderOption;
  /** People born in this era, from its first day to its last (`ERAS`); Reiwa runs through `today`. */
  era?: Era;
  /** Names of people born in this decade (1950 for the 1950s). */
  decade?: number;
  /** People born between these whole years, inclusive, and no later than `today`. Default 1950 to 2007, adults today. `era` and `decade` take precedence. */
  born?: { from: number; to: number };
  /** Family names typical of a region. */
  region?: Region;
  /**
   * The date ages are counted to and no birth date passes: "YYYY-MM-DD" (that day exactly), or a Date, read as the day it is in Japan
   * (UTC+9) so it gives the same day on every machine. Default: today in Japan. Set it, with the seed, for output that never changes.
   */
  today?: Date | string;
  /** Optional dataset fingerprint saved with a fixture. A mismatch with DATASET_VERSION throws a RangeError. */
  datasetVersion?: string;
  /**
   * What to do when the years asked for have too few named people in the data (births after about 2005 are thin in Wikidata).
   * Default true: take the given names from the nearest decades that have them, widening ten years at a time (the birth dates stay in
   * the years asked for). false: only names with at least one counted bearer born in a decade the years touch, and an error when there
   * are none. Either way the birth date is inside the years asked for; the counts are by decade, so a strict name fits the decade, not the day.
   */
  widen?: boolean;
  /**
   * Default true: a full name written the same as a famous living person's (Wikidata: people with Wikipedia articles in 12 or more languages) is drawn again,
   * whatever its reading. false turns the check off.
   */
  avoidFamous?: boolean;
  /** Written full names never to give ("山田太郎", spaces and old kanji forms ignored), such as your own staff's, for public demos. */
  exclude?: readonly string[];
}

/**
 * Options for many people at once: the options of one person, and how many, the share of women and whether every full name is different.
 *
 * @example
 * ```ts
 * import { people, type PeopleOptions } from "@johnmorrisdotca/nanori";
 *
 * const options: PeopleOptions = { seed: "o", count: 4, femaleShare: 0.75 };
 * console.log(people(options).map((p) => p.gender));
 * ```
 */
export interface PeopleOptions extends PersonOptions {
  /** How many. Default 10. */
  count?: number;
  /** The share of women when `gender` is "any", 0 to 1. Default 0.5. */
  femaleShare?: number;
  /**
   * Default true: never the same full name with the same reading twice (佐藤 健 read けん and 佐藤 健 read たける are two names).
   * "written": never the same written full name twice, whatever the reading. false: repeats allowed.
   */
  unique?: boolean | "written";
}

/**
 * Options for a family that shares one family name: the options of one person and how many children.
 *
 * @example
 * ```ts
 * import { family, type FamilyOptions } from "@johnmorrisdotca/nanori";
 *
 * const options: FamilyOptions = { seed: "o", children: 3 };
 * console.log(family(options).children.length);
 * ```
 */
export interface FamilyOptions extends PersonOptions {
  /** How many children. Default 2. */
  children?: number;
}

/**
 * A family: two parents and their children, all with one family name.
 *
 * @example
 * ```ts
 * import { family, type Family } from "@johnmorrisdotca/nanori";
 *
 * const f: Family = family({ seed: "f" });
 * console.log(f.family.kanji, f.parents.length, f.children.length);
 * ```
 */
export interface Family {
  /** The shared family name. */
  family: NamePart;
  parents: Person[];
  children: Person[];
}

/**
 * One way a name is written, found by its reading (`waysToWrite`) or by its kanji (`readingsOf`).
 *
 * @example
 * ```ts
 * import { waysToWrite, type Spelling } from "@johnmorrisdotca/nanori";
 *
 * const first: Spelling | undefined = waysToWrite("Haruto")[0];
 * console.log(first?.kanji, first?.count);
 * ```
 */
export interface Spelling {
  kanji: string;
  hiragana: string;
  romaji: string;
  kind: "family" | "given";
  /** For given names: who carries it. */
  gender?: Gender | "unisex";
  /** How many people in the source data carry it. */
  count: number;
}

/**
 * What the data holds, in numbers.
 *
 * @example
 * ```ts
 * import { stats, type Stats } from "@johnmorrisdotca/nanori";
 *
 * const s: Stats = stats();
 * console.log(s.familyNames, s.givenNames, s.kanji);
 * ```
 */
export interface Stats {
  familyNames: number;
  givenNames: number;
  maleNames: number;
  femaleNames: number;
  unisexNames: number;
  readings: number;
  kanji: number;
  themes: Theme[];
  /** The share of the source's people whose family name is in the data loaded, 0 to 1. */
  familyNameCoverage: number;
}

/**
 * What `splitName` finds: the two names, their readings when they are known or fit, how the reading given fits, and how sure the split is.
 *
 * @example
 * ```ts
 * import { splitName, type SplitResult } from "@johnmorrisdotca/nanori";
 *
 * const r: SplitResult | null = splitName("山田太郎", "やまだたろう");
 * console.log(r?.family, r?.given, r?.reading);
 * ```
 */
export interface SplitResult {
  family: string;
  given: string;
  /** The family name's reading: the most common one in the data, or, when a reading was given, its part that fits. */
  familyReading?: string;
  /** The given name's reading, the same way. Never given when the reading does not fit. */
  givenReading?: string;
  /**
   * Only when a reading was given: "known" when real people write both names so, "plausible" when the kanji can take it, "mismatch" when
   * no split of the reading fits the names (then no reading part is given).
   */
  reading?: "known" | "plausible" | "mismatch";
  /** 0 to 1: 1 only for a split given with a space or a single clear split whose reading, if given, is known. */
  confidence: number;
}


/**
 * One candidate boundary, with counts for each written part and the result of checking supplied kana.
 *
 * @example
 * ```ts
 * import { splitNameCandidates, type SplitCandidate } from "@johnmorrisdotca/nanori";
 *
 * const top: SplitCandidate | undefined = splitNameCandidates("山田太郎").candidates[0];
 * console.log(top?.evidence.familyCount, top?.evidence.givenCount);
 * ```
 */
export interface SplitCandidate extends SplitResult {
  evidence: {
    /** True when a space in the input explicitly marked the boundary. */
    separator: boolean;
    /** Number of source bearers of the written family name, across readings. */
    familyCount: number;
    /** Number of source bearers of the written given name, across readings. */
    givenCount: number;
  };
}

/**
 * Ranked boundary candidates and a recommendation, or an explicit reason to ask for confirmation.
 *
 * @example
 * ```ts
 * import { splitNameCandidates, type SplitAnalysis } from "@johnmorrisdotca/nanori";
 *
 * const result: SplitAnalysis = splitNameCandidates("山");
 * console.log(result.best, result.abstention);
 * ```
 */
export interface SplitAnalysis {
  /** The recommended boundary, or null when the evidence does not support a recommendation. */
  best: SplitCandidate | null;
  /** Boundaries with evidence in order, strongest first. */
  candidates: SplitCandidate[];
  /** Why no boundary was recommended. Null when there is a recommendation. */
  abstention: "invalid-input" | "too-short" | "reading-mismatch" | "insufficient-evidence" | "ambiguous" | null;
}
