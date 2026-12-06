/** The public types. Every option is optional: `person()` with nothing works. */
import type { THEME_KEYS } from "./data/lists.ts";

/** A person's gender as the source records it. */
export type Gender = "male" | "female";

/** Which given names to pick from. "unisex" is a name borne by both, at least one in five of the less common sex. */
export type GenderOption = Gender | "unisex" | "any";

/** An era of the Japanese calendar: Meiji 1868–1912, Taishō 1912–1926, Shōwa 1926–1989, Heisei 1989–2019, Reiwa 2019 on. */
export type Era = "meiji" | "taisho" | "showa" | "heisei" | "reiwa";

/** How common the names are. "common" follows how often real people carry them (a realistic class list); "mixed" flattens it; "rare" picks only the less common names, evenly. */
export type Rarity = "common" | "mixed" | "rare";

/** A region of Japan, for family names typical of it (from where the source's people were born). */
export type Region = "hokkaido" | "tohoku" | "kanto" | "chubu" | "kansai" | "chugoku" | "shikoku" | "kyushu" | "okinawa";

/** A theme of meaning, from the English meanings of a name's kanji. */
export type Theme = (typeof THEME_KEYS)[number];

/** Which list of kanji a kanji is on: 常用漢字 (jōyō, everyday use), 人名用漢字 (jinmeiyō, allowed in names), or neither. */
export type KanjiList = "joyo" | "jinmeiyo" | "other";

/** One character of a name and how it is read in this name. */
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

/** A family name or a given name, written every way a form or a database may need. */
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

/** A given name, with who carries it. */
export interface GivenName extends NamePart {
  kind: "given";
  /** "male" or "female" when at least four in five of its bearers are; otherwise "unisex". */
  gender: Gender | "unisex";
  /** The share of its bearers that are male, 0 to 1. */
  maleShare: number;
}

/** A whole name in one script, family name first (Japanese order). */
export interface FullName {
  kanji: string;
  hiragana: string;
  katakana: string;
  halfWidthKatakana: string;
  romaji: string;
  ascii: string;
  passport: string;
}

/** A made-up person: a real family name and a real given name put together, with a birth date that fits the given name's era. */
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

/** Options every generator takes. */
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

/** Options for given names and people. */
export interface PersonOptions extends PickOptions {
  /** Which given names. Default "any" (half male, half female for people). */
  gender?: GenderOption;
  /** Names of people born in this era. */
  era?: Era;
  /** Names of people born in this decade (1950 for the 1950s). */
  decade?: number;
  /** Names of people born between these years, inclusive. Default 1950 to 2007, adults today. `era` and `decade` take precedence. */
  born?: { from: number; to: number };
  /** Family names typical of a region. */
  region?: Region;
  /** The date ages are counted to: a Date or YYYY-MM-DD. Default today. Set it for output that never changes. */
  today?: Date | string;
  /**
   * What to do when the years asked for have too few named people in the data (births after about 2005 are thin in Wikidata).
   * Default true: take the given names from the nearest decades that have them, widening ten years at a time (the birth dates stay in
   * the years asked for). false: only names whose bearers were born in those years, and an error when there are none.
   */
  widen?: boolean;
}

/** Options for many people at once. */
export interface PeopleOptions extends PersonOptions {
  /** How many. Default 10. */
  count?: number;
  /** The share of women when `gender` is "any", 0 to 1. Default 0.5. */
  femaleShare?: number;
  /** Never the same full name twice. Default true. */
  unique?: boolean;
}

/** Options for a family that shares one family name. */
export interface FamilyOptions extends PersonOptions {
  /** How many children. Default 2. */
  children?: number;
}

/** A family: two parents and their children, all with one family name. */
export interface Family {
  /** The shared family name. */
  family: NamePart;
  parents: Person[];
  children: Person[];
}

/** One way a name is written, found by its reading. */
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

/** What the data holds, in numbers. */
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
