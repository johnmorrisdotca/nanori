/** The functions every entry exports, over the data set it is given. */
import { VARIANTS } from "./data/lists.ts";
import { isKana, isKanjiChar, normalizeWidth } from "./kana.ts";
import type { Nanori } from "./nanori.ts";
import { characters, withoutSelectors } from "./selectors.ts";
import type { GenderOption, GivenName, NamePart, Person, PersonOptions, Theme } from "./types.ts";

/**
 * Old and variant kanji forms turned into the standard form: 髙 becomes 高, 﨑 becomes 崎, 邊 becomes 辺. Everything else is kept.
 *
 * @param text The text to change.
 * @returns The text with each old form replaced.
 * @example
 * ```ts
 * import { toStandardForms } from "@johnmorrisdotca/nanori";
 *
 * console.log(toStandardForms("髙橋"), toStandardForms("渡邊"));
 * ```
 */
export function toStandardForms(text: string): string {
  const map = new Map<string, string>();
  const pairs = [...VARIANTS];
  for (let i = 0; i + 1 < pairs.length; i += 2) map.set(pairs[i]!, pairs[i + 1]!);
  // a selector goes with the form it was chosen for, so it is dropped where the kanji changes
  return characters(text).map((ch) => map.get(String.fromCodePoint(ch.codePointAt(0)!)) ?? ch).join("");
}

/**
 * True when two spellings are the same name but for old or variant kanji forms (髙橋 and 高橋), spaces, width, separately stored voicing marks and variation selectors ignored.
 *
 * @param a One spelling.
 * @param b The other spelling.
 * @returns True when they match after the old forms are made standard, false otherwise.
 * @example
 * ```ts
 * import { sameName } from "@johnmorrisdotca/nanori";
 *
 * console.log(sameName("髙橋", "高橋"), sameName("髙橋", "高田"));
 * ```
 */
export function sameName(a: string, b: string): boolean {
  const key = (name: string) => toStandardForms(withoutSelectors(normalizeWidth(name)).replace(/\s/g, ""));
  return key(a) === key(b);
}

/** The competing package's eight tags, each as the themes that mean it, so code written for it keeps working. */
const OLD_TAGS: Record<string, Theme[]> = {
  nature: ["plants", "flowers", "land", "water", "sea", "sky", "seasons", "animals"],
  peace: ["peace"],
  strength: ["strength"],
  beauty: ["beauty", "flowers"],
  love: ["joy"],
  light: ["light"],
  wisdom: ["wisdom"],
  season: ["seasons"],
};

/** The shape the `nihon-name-generator` package returns, so this package can stand in for it. */
export interface LegacyName {
  kanji: string;
  reading: string;
  romaji: string;
  meaning: string;
  kanjiCount: number;
  tags: string[];
  gender?: "male" | "female" | "unisex";
}

export function makeApi(nanori: Nanori) {
  const legacy = (n: NamePart | GivenName): LegacyName => ({
    kanji: n.kanji,
    reading: n.hiragana,
    romaji: n.romaji,
    meaning: n.parts.filter((p) => p.meaning).map((p) => (p.reading ? `${p.reading} (${p.meaning})` : p.meaning)).join(" + "),
    kanjiCount: n.parts.filter((p) => isKanjiChar(p.char)).length,
    tags: n.themes,
    ...("gender" in n ? { gender: n.gender } : {}),
  });
  const legacyThemes = (tag?: string): Theme[] | undefined => (!tag || tag === "all" ? undefined : (OLD_TAGS[tag] ?? [tag as Theme]));
  const legacyLength = (k?: string | number) => (k === undefined || k === "all" ? undefined : Number(k));
  const legacyGender = (g?: string): GenderOption => (g === "male" || g === "female" || g === "unisex" ? g : "any");

  return {
    /** Family names in the shape of `nihon-name-generator`'s generateSurnames (no cap of 10). */
    generateSurnames(options: { count?: number; kanjiCount?: string | number; tag?: string; seed?: string | number } = {}): LegacyName[] {
      return nanori.surnames({ count: options.count ?? 1, legacy: true, length: legacyLength(options.kanjiCount), themes: legacyThemes(options.tag), seed: options.seed }).map(legacy);
    },
    /** Given names in the shape of `nihon-name-generator`'s generateGivenNames. */
    generateGivenNames(options: { count?: number; gender?: string; kanjiCount?: string | number; tag?: string; seed?: string | number } = {}): LegacyName[] {
      return nanori.givens({ count: options.count ?? 1, legacy: true, gender: legacyGender(options.gender), length: legacyLength(options.kanjiCount), themes: legacyThemes(options.tag), seed: options.seed, born: { from: 1868, to: 2026 } }).map(legacy);
    },
    /** Full names in the shape of `nihon-name-generator`'s generateFullNames. */
    generateFullNames(options: { count?: number; gender?: string; tag?: string; seed?: string | number } = {}) {
      return nanori.people({ count: options.count ?? 1, legacy: true, gender: legacyGender(options.gender), themes: legacyThemes(options.tag), seed: options.seed }).map((p) => {
        const s = legacy(p.family);
        const g = legacy(p.given);
        return { kanji: `${s.kanji} ${g.kanji}`, reading: `${s.reading} ${g.reading}`, romaji: `${s.romaji} ${g.romaji}`, meaning: `${s.meaning} + ${g.meaning}`, surname: s, givenName: g, kanjiCount: s.kanjiCount + g.kanjiCount, tags: [...new Set([...s.tags, ...g.tags])], gender: p.given.gender };
      });
    },
    /** Search in the shape of `nihon-name-generator`'s searchNames. */
    searchNames(query: string, options: { type?: "surname" | "given" | "all"; gender?: string } = {}) {
      const kind = options.type === "surname" ? "family" : options.type === "given" ? "given" : undefined;
      return nanori.search(query, { kind, gender: legacyGender(options.gender), limit: 1000 }).map((n) => ({ ...legacy(n), type: n.kind === "family" ? "surname" : "given" }));
    },
    /** The theme tags. */
    getAvailableTags(): string[] {
      return [...nanori.stats().themes];
    },
    /** Counts, in the shape of `nihon-name-generator`'s getStats. */
    getStats() {
      const s = nanori.stats();
      return { surnames: s.familyNames, maleNames: s.maleNames, femaleNames: s.femaleNames, unisexNames: s.unisexNames, totalNames: s.familyNames + s.givenNames, availableTags: s.themes };
    },
    /**
     * The person part of a faker-style API (firstName, lastName, fullName, sex), seeded, with real Japanese names in place of faker's ja locale.
     * `script` chooses kanji (default), katakana, romaji or the other scripts of a name.
     */
    fakerPerson(options: NonNullable<Parameters<Nanori["personStream"]>[0]> & { script?: "kanji" | "hiragana" | "katakana" | "romaji" | "ascii" } = {}) {
      const next = nanori.personStream(options);
      const script = options.script ?? "kanji";
      const roman = script === "romaji" || script === "ascii";
      const sex = (s?: string) => (s === "male" || s === "female" ? { gender: s as "male" | "female" } : {});
      return {
        firstName: (s?: "male" | "female") => next(sex(s)).given[script],
        lastName: () => next().family[script],
        fullName: (o: { firstName?: string; lastName?: string; sex?: "male" | "female" } = {}) => {
          const p: Person = next(sex(o.sex));
          const first = o.firstName ?? p.given[script];
          const last = o.lastName ?? p.family[script];
          return roman ? `${first} ${last}` : `${last} ${first}`;
        },
        sex: () => next().gender,
        person: (o: PersonOptions = {}) => next(o),
      };
    },
    /**
     * Checks a given name against the law on characters in names (戸籍法施行規則 article 60): jōyō and jinmeiyō kanji, hiragana, katakana,
     * ー and the repeat marks. Family names are not limited this way.
     */
    checkGivenName(text: string): { ok: boolean; problems: Array<{ char: string; reason: string }> } {
      const joined = withoutSelectors(text).replace(/[ぁ-ゖゝァ-ヺヽ][\u3099\u309a]/g, (pair) => pair.normalize("NFC"));
      const problems = [...joined.replace(/[\s\u3000]/g, "")].flatMap((ch) =>
        isKana(ch) || /^[ー々ゝゞヽヾ]$/.test(ch) ? [] : !isKanjiChar(ch) ? [{ char: ch, reason: "not kanji or kana" }] : nanori.kanjiList(ch) === "other" ? [{ char: ch, reason: "not on the jōyō or jinmeiyō lists" }] : [],
      );
      return { ok: problems.length === 0 && text.trim().length > 0, problems };
    },
  };
}
