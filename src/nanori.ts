/** The generator and the lookups over one set of data (the small core, or the full set). */
import { DECADE_PEOPLE, FIRST_DECADE, JINMEIYO, JOYO, PEOPLE, THEME_KEYS, VARIANTS } from "./data/lists.ts";
import { isKana, isKanjiChar, toHalfWidthKatakana, toHiragana, toKatakana } from "./kana.ts";
import { createRandom, pickWeighted, type Random } from "./random.ts";
import { capitalize, fromRomaji, romajiKey, toRomaji } from "./romaji.ts";
import type { Era, Family, FamilyOptions, FullName, GenderOption, GivenName, KanjiList, KanjiPart, NamePart, PeopleOptions, Person, PersonOptions, PickOptions, Region, Spelling, Stats, Theme } from "./types.ts";

/** The text tables a data set is made of (see scripts/build-data.mjs for their lines). */
export interface DataSources {
  surnames: string[];
  given: string[];
  kanji: string[];
}

interface Entry {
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

interface KanjiRow {
  meaning: string;
  strokes: number | null;
  list: KanjiList;
  readings: Array<[string, number]>;
  kun: string[];
}

/**
 * The nine regions of Japan that `region` takes, from Hokkaidō to Okinawa.
 *
 * @example
 * ```ts
 * import { REGIONS } from "@johnmorrisdotca/nanori";
 *
 * console.log(REGIONS.join(", "));
 * ```
 */
export const REGIONS: readonly Region[] = ["hokkaido", "tohoku", "kanto", "chubu", "kansai", "chugoku", "shikoku", "kyushu", "okinawa"];
/**
 * The years of each era that `era` takes: the first year (inclusive) and the last year (exclusive) of Meiji, Taishō, Shōwa, Heisei and Reiwa.
 *
 * @example
 * ```ts
 * import { ERAS } from "@johnmorrisdotca/nanori";
 *
 * console.log(ERAS.showa, ERAS.heisei);
 * ```
 */
export const ERAS: Readonly<Record<Era, { from: number; to: number }>> = {
  meiji: { from: 1868, to: 1912 },
  taisho: { from: 1912, to: 1926 },
  showa: { from: 1926, to: 1989 },
  heisei: { from: 1989, to: 2019 },
  reiwa: { from: 2019, to: 2026 },
};
const DEFAULT_BORN = { from: 1950, to: 2007 };
const DECADE_COUNT = 17;
const LAST_YEAR = FIRST_DECADE + DECADE_COUNT * 10 - 1;

const num = (s: string | undefined) => (s ? parseInt(s, 36) : 0);
const list = (s: string | undefined, length: number) => {
  const out = new Array<number>(length).fill(0);
  (s ?? "").split(",").forEach((v, i) => {
    if (i < length) out[i] = num(v);
  });
  return out;
};
const themeBits = (s: string | undefined) => [...(s ?? "")].reduce((bits, ch) => bits | (1 << parseInt(ch, 36)), 0);

/** Name objects are shared between the people that carry them, so they are frozen: copy one before changing it. */
function freeze<T extends NamePart>(part: T): T {
  part.parts.forEach(Object.freeze);
  Object.freeze(part.parts);
  Object.freeze(part.themes);
  return Object.freeze(part);
}

function fail(message: string): never {
  throw new RangeError(`nanori: ${message}`);
}

/** Makes the whole API over one data set. Parsing waits for the first call. */
export function createNanori(load: () => DataSources) {
  let parsed: { surnames: Entry[]; given: Entry[]; kanji: Map<string, KanjiRow> } | null = null;
  const data = () => {
    if (parsed) return parsed;
    const src = load();
    const surnames = src.surnames.flatMap((text) =>
      text.split("\n").filter(Boolean).map((line): Entry => {
        const [kanji, reading, count, regions, themes] = line.split("|");
        return { kind: "family", kanji: kanji!, pieces: reading!.includes(".") ? reading!.split(".") : null, kana: reading!.replace(/\./g, ""), count: num(count), m: 0, f: 0, decades: [], regions: list(regions, 9), themes: themeBits(themes), item: -1 };
      }),
    );
    const given = src.given.flatMap((text) =>
      text.split("\n").filter(Boolean).map((line): Entry => {
        const [kanji, reading, m, f, decades, themes, sex] = line.split("|");
        const male = num(m);
        const female = num(f);
        const byDecade = list(decades, DECADE_COUNT);
        return { kind: "given", kanji: kanji!, pieces: reading!.includes(".") ? reading!.split(".") : null, kana: reading!.replace(/\./g, ""), count: byDecade.reduce((a, b) => a + b, 0), m: male, f: female, decades: byDecade, regions: [], themes: themeBits(themes), item: sex === "m" ? 1 : sex === "f" ? 0 : sex === "u" ? 0.5 : -1 };
      }),
    );
    const kanji = new Map<string, KanjiRow>();
    for (const text of src.kanji)
      for (const line of text.split("\n")) {
        if (!line) continue;
        const [ch, meaning, strokes, mark, readings, kun] = line.split("|");
        kanji.set(ch!, {
          meaning: meaning ?? "",
          strokes: strokes ? Number(strokes) : null,
          list: mark === "j" ? "joyo" : mark === "n" ? "jinmeiyo" : "other",
          readings: (readings ?? "").split(" ").filter(Boolean).map((pair) => {
            const [r, n] = pair.split(":");
            return [r!, num(n)];
          }),
          kun: (kun ?? "").split(" ").filter(Boolean),
        });
      }
    parsed = { surnames, given, kanji };
    return parsed;
  };

  // ---------- the official lists ----------
  /** Which list a kanji is on: "joyo" (常用漢字), "jinmeiyo" (人名用漢字) or "other". Kana and 々 are always allowed and count as "joyo". */
  function kanjiList(ch: string): KanjiList {
    if (isKana(ch) || ch === "々" || ch === "ー" || ch === "ゝ" || ch === "ゞ" || ch === "ヽ" || ch === "ヾ") return "joyo";
    if (JOYO.includes(ch)) return "joyo";
    if (JINMEIYO.includes(ch)) return "jinmeiyo";
    return "other";
  }

  // ---------- turning entries into names ----------
  function partsOf(entry: Entry): KanjiPart[] {
    const chars = [...entry.kanji];
    const table = data().kanji;
    return chars.map((char, i) => {
      const row = table.get(char);
      return { char, reading: isKana(char) ? toHiragana(char) : entry.pieces ? (entry.pieces[i] ?? null) : chars.length === 1 ? entry.kana : null, meaning: row?.meaning ?? "", strokes: row?.strokes ?? null, list: kanjiList(char) };
    });
  }
  const themesOfBits = (bits: number): Theme[] => THEME_KEYS.filter((_, i) => bits & (1 << i));
  const made = new WeakMap<Entry, NamePart>();
  function namePart(entry: Entry): NamePart {
    const cached = made.get(entry);
    if (cached) return cached;
    const part = freeze(makePart(entry));
    made.set(entry, part);
    return part;
  }
  function makePart(entry: Entry): NamePart {
    const pieces = entry.pieces ?? [entry.kana];
    const romaji = capitalize(toRomaji(pieces));
    return {
      kind: entry.kind,
      kanji: entry.kanji,
      hiragana: entry.kana,
      katakana: toKatakana(entry.kana),
      halfWidthKatakana: toHalfWidthKatakana(entry.kana),
      romaji,
      ascii: capitalize(toRomaji(pieces, "ascii")),
      passport: toRomaji(pieces, "passport"),
      parts: partsOf(entry),
      themes: themesOfBits(entry.themes),
      count: entry.count,
    };
  }
  // the bearers' sexes, with Wikidata's given-name item counted as one more bearer when it says whom the name is for: it settles a tie,
  // and never outweighs the people. A name still even (うい: one man, one woman, no item) is given to neither men nor women, only "unisex".
  const maleShare = (e: Entry) => {
    const k = e.item < 0 ? 0 : 1;
    const n = e.m + e.f + k;
    return n ? (e.m + k * Math.max(0, e.item)) / n : 0.5;
  };
  const genderOf = (e: Entry): GivenName["gender"] => (maleShare(e) >= 0.8 ? "male" : maleShare(e) <= 0.2 ? "female" : "unisex");
  const madeGiven = new WeakMap<Entry, GivenName>();
  function givenName(entry: Entry): GivenName {
    let g = madeGiven.get(entry);
    if (!g) madeGiven.set(entry, (g = freeze({ ...makePart(entry), kind: "given", gender: genderOf(entry), maleShare: Math.round(maleShare(entry) * 1000) / 1000 })));
    return g;
  }

  // ---------- pools ----------
  function range(o: PersonOptions): { from: number; to: number } {
    if (o.era) return ERAS[o.era] ?? fail(`unknown era "${o.era}"; use meiji, taisho, showa, heisei or reiwa`);
    if (o.decade !== undefined) {
      if (!Number.isInteger(o.decade) || o.decade % 10 !== 0) fail(`decade must be a year ending in 0, such as 1950; got ${o.decade}`);
      return { from: o.decade, to: o.decade + 9 };
    }
    if (o.born) {
      if (!(o.born.from <= o.born.to)) fail("born.from must not be after born.to");
      return o.born;
    }
    return DEFAULT_BORN;
  }
  const decadeIndex = (year: number) => Math.max(0, Math.min(DECADE_COUNT - 1, Math.floor((year - FIRST_DECADE) / 10)));
  // A name belongs to a decade when two or more of its bearers were born within ten years either side of it and, counted against how many
  // people of the data were born in each decade, at least 15% of its use falls there: a stray bearer (one 貞雄 born in 2000, one 洋子 in
  // the 1900s) does not make it a name of then.
  function eraFit(e: Entry): number[] {
    if (e.fit) return e.fit;
    const rate = e.decades.map((n, d) => n / Math.max(2000, DECADE_PEOPLE[d] ?? 0));
    const total = rate.reduce((a, b) => a + b, 0);
    const near = (a: number[], d: number) => (a[d - 1] ?? 0) + a[d]! + (a[d + 1] ?? 0);
    e.fit = e.decades.map((n, d) => (near(e.decades, d) >= 2 && near(rate, d) >= 0.15 * total ? n : 0));
    return e.fit;
  }
  // how much of a name's use falls in these years: with widened years (Reiwa), names of the later decades come before the earlier ones
  function typicality(e: Entry, from: number, to: number): number {
    let inside = 0;
    let all = 0;
    e.decades.forEach((n, d) => {
      const r = n / Math.max(2000, DECADE_PEOPLE[d] ?? 0);
      all += r;
      if (d >= decadeIndex(from) && d <= decadeIndex(to)) inside += r;
    });
    return all ? inside / all : 0;
  }
  function eraWeight(e: Entry, from: number, to: number): number {
    const fit = eraFit(e);
    let w = 0;
    for (let d = decadeIndex(from); d <= decadeIndex(to); d++) w += fit[d] ?? 0;
    return w;
  }
  const pools = new Map<string, { entries: Entry[]; cumulative: Float64Array }>();
  function filterBasic(entries: Entry[], o: PickOptions): Entry[] {
    if (o.length !== undefined && !(Number.isInteger(o.length) && o.length >= 1 && o.length <= 5)) fail(`length must be 1 to 5; got ${o.length}`);
    const wanted = o.themes?.length ? o.themes.reduce((bits, t) => {
      const i = THEME_KEYS.indexOf(t);
      if (i < 0) fail(`unknown theme "${t}"; the themes are ${THEME_KEYS.join(", ")}`);
      return bits | (1 << i);
    }, 0) : 0;
    return entries.filter((e) => (o.length === undefined || [...e.kanji].length === o.length) && (!wanted || e.themes & wanted));
  }
  function rarityWeights(entries: Entry[], weights: number[], rarity: PickOptions["rarity"] = "common"): number[] {
    if (rarity === "common") return weights;
    if (rarity === "mixed") return weights.map(Math.sqrt);
    if (rarity === "rare") {
      const sorted = weights.filter((w) => w > 0).sort((a, b) => b - a);
      // the names past the ones that cover the first 60% of people
      const total = sorted.reduce((a, b) => a + b, 0);
      let run = 0;
      let cut = sorted[0] ?? 0;
      for (const w of sorted) {
        run += w;
        cut = w;
        if (run >= total * 0.6) break;
      }
      return weights.map((w) => (w > 0 && w < cut ? 1 : 0));
    }
    return fail(`rarity must be common, mixed or rare; got "${rarity}"`);
  }
  function pool(key: string, source: () => Entry[], weightOf: (e: Entry) => number, rarity: PickOptions["rarity"]) {
    let p = pools.get(key);
    if (p) return p;
    const entries = source();
    let w = entries.map(weightOf);
    const kept = entries.filter((_, i) => w[i]! > 0);
    w = rarityWeights(kept, w.filter((x) => x > 0), rarity);
    const final = kept.filter((_, i) => w[i]! > 0);
    const weights = w.filter((x) => x > 0);
    const cumulative = new Float64Array(weights.length);
    let run = 0;
    weights.forEach((x, i) => (cumulative[i] = run += x));
    p = { entries: final, cumulative };
    pools.set(key, p);
    return p;
  }
  function surnamePool(o: PersonOptions) {
    const r = o.region === undefined ? -1 : REGIONS.indexOf(o.region);
    if (o.region !== undefined && r < 0) fail(`unknown region "${o.region}"; use ${REGIONS.join(", ")}`);
    const key = `s|${r}|${o.rarity}|${o.length}|${o.themes?.join(",")}`;
    return pool(key, () => filterBasic(data().surnames, o), (e) => (r < 0 ? e.count : e.regions[r]!), o.rarity);
  }
  function givenPool(o: PersonOptions, gender: GenderOption) {
    const { from, to } = range(o);
    if (!["male", "female", "unisex", "any"].includes(gender)) fail(`gender must be male, female, unisex or any; got "${gender}"`);
    // widen the years until there are names: few notable people were born after 2010
    for (let widen = 0; widen <= (o.widen === false ? 0 : 60); widen += 10) {
      const last = widen + 10 > (o.widen === false ? 0 : 60);
      const lo = Math.max(FIRST_DECADE, from - widen);
      const hi = Math.min(LAST_YEAR, to + widen);
      const key = `g|${gender}|${lo}|${hi}|${o.rarity}|${o.length}|${o.themes?.join(",")}`;
      const p = pool(key, () => filterBasic(data().given, o), (e) => {
        const base = widen ? eraWeight(e, lo, hi) * typicality(e, lo, hi) : eraWeight(e, lo, hi);
        const share = maleShare(e);
        if (gender === "male") return share > 0.5 ? base * share : 0;
        if (gender === "female") return share < 0.5 ? base * (1 - share) : 0;
        if (gender === "unisex") return share > 0.2 && share < 0.8 ? base : 0;
        return base;
      }, o.rarity);
      // stop once the years hold enough people to give a fair spread of names (2,000 or more), or when asked not to widen
      let born = 0;
      for (let d = decadeIndex(lo); d <= decadeIndex(hi); d++) born += DECADE_PEOPLE[d] ?? 0;
      if (p.entries.length && (born >= 2000 || last)) return { ...p, from: lo, to: hi };
    }
    return fail(o.widen === false ? "no given name has bearers born in these years; leave widen on to take names from the nearest decades" : "no given name fits these options");
  }
  const pick = (p: { entries: Entry[]; cumulative: Float64Array }, random: Random) => {
    if (!p.entries.length) fail("no name fits these options");
    return p.entries[pickWeighted(p.cumulative, random)]!;
  };

  // ---------- people ----------
  function todayOf(o: PersonOptions): { y: number; m: number; d: number } {
    const t = o.today === undefined ? new Date() : typeof o.today === "string" ? new Date(`${o.today}T00:00:00Z`) : o.today;
    if (Number.isNaN(t.getTime())) fail(`today is not a date: ${String(o.today)}`);
    return typeof o.today === "string" ? { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() } : { y: t.getFullYear(), m: t.getMonth() + 1, d: t.getDate() };
  }
  function birth(entry: Entry, from: number, to: number, random: Random, today: { y: number; m: number; d: number }) {
    const hi = Math.min(to, today.y);
    const lo = Math.min(from, hi);
    // the decade by how many of the name's bearers were born in it and how many of its years are in the range, then a day within both
    const weights: number[] = [];
    const decades: number[] = [];
    const fit = eraFit(entry);
    for (let d = decadeIndex(lo); d <= decadeIndex(hi); d++) {
      const start = FIRST_DECADE + d * 10;
      decades.push(d);
      weights.push(fit[d]! * (Math.min(hi, start + 9) - Math.max(lo, start) + 1));
    }
    // no bearer born in the range (a name taken from the nearest decades): any year in it
    if (decades.every((d) => !fit[d])) decades.forEach((d, i) => (weights[i] = Math.min(hi, FIRST_DECADE + d * 10 + 9) - Math.max(lo, FIRST_DECADE + d * 10) + 1));
    let run = 0;
    const cumulative = weights.map((w) => (run += w));
    const decade = FIRST_DECADE + decades[pickWeighted(cumulative, random)]! * 10;
    const y0 = Math.max(lo, decade);
    const y1 = Math.min(hi, decade + 9);
    const year = y0 + Math.floor(random() * (y1 - y0 + 1));
    const month = 1 + Math.floor(random() * 12);
    const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
    let day = 1 + Math.floor(random() * days);
    let m = month;
    if (year === today.y && (m > today.m || (m === today.m && day > today.d))) {
      m = today.m;
      day = Math.max(1, today.d - 1 - Math.floor(random() * 3)) || 1;
    }
    const age = today.y - year - (today.m < m || (today.m === m && today.d < day) ? 1 : 0);
    return { birthYear: year, birthDate: `${year}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`, age: Math.max(0, age) };
  }
  function fullName(family: NamePart, given: NamePart): FullName {
    return {
      kanji: `${family.kanji} ${given.kanji}`,
      hiragana: `${family.hiragana} ${given.hiragana}`,
      katakana: `${family.katakana} ${given.katakana}`,
      halfWidthKatakana: `${family.halfWidthKatakana} ${given.halfWidthKatakana}`,
      romaji: `${family.romaji} ${given.romaji}`,
      ascii: `${family.ascii} ${given.ascii}`,
      passport: `${family.passport} ${given.passport}`,
    };
  }
  function makePerson(o: PersonOptions, random: Random, gender: "male" | "female" | "unisex", familyEntry?: Entry): Person {
    const surname = familyEntry ?? pick(surnamePool(o), random);
    const gp = givenPool(o, gender);
    const entry = pick(gp, random);
    const g = givenName(entry);
    const sex = gender === "unisex" ? (random() < maleShare(entry) ? "male" : "female") : gender;
    const family = namePart(surname);
    const asked = range(o);
    return { family, given: g, gender: sex, name: fullName(family, g), ...birth(entry, asked.from, asked.to, random, todayOf(o)), ...(o.region ? { region: o.region } : {}) };
  }
  const genderFor = (o: PersonOptions, random: Random, femaleShare = 0.5): "male" | "female" | "unisex" => {
    const g = o.gender ?? "any";
    if (g === "any") return random() < femaleShare ? "female" : "male";
    if (g !== "male" && g !== "female" && g !== "unisex") fail(`gender must be male, female, unisex or any; got "${g}"`);
    return g;
  };

  /** One made-up person: a real family name, a real given name that fits the gender and era, a birth date and an age. */
  function person(options: PersonOptions = {}): Person {
    const random = createRandom(options.seed);
    return makePerson(options, random, genderFor(options, random));
  }

  /** A seeded stream of people: each call gives the next one. Options given to a call are laid over the stream's. */
  function personStream(options: PersonOptions = {}): (over?: PersonOptions) => Person {
    const random = createRandom(options.seed);
    return (over = {}) => {
      const o = { ...options, ...over };
      return makePerson(o, random, genderFor(o, random));
    };
  }

  /** Many made-up people, by default never the same full name twice. Fast for tens of thousands. */
  function people(options: PeopleOptions = {}): Person[] {
    const count = options.count ?? 10;
    if (!Number.isInteger(count) || count < 0) fail(`count must be a whole number, 0 or more; got ${count}`);
    const share = options.femaleShare ?? 0.5;
    if (!(share >= 0 && share <= 1)) fail(`femaleShare must be 0 to 1; got ${share}`);
    const random = createRandom(options.seed);
    const out: Person[] = [];
    const seen = new Set<string>();
    const unique = options.unique ?? true;
    let women = 0;
    for (let i = 0; i < count; i++) {
      let gender = genderFor(options, random, share);
      // keep the balance close to the share asked for
      if ((options.gender ?? "any") === "any") gender = women < Math.round((i + 1) * share) ? "female" : women > Math.round(i * share) ? "male" : gender;
      let p: Person | null = null;
      for (let tries = 0; tries < 200; tries++) {
        const candidate = makePerson(options, random, gender);
        if (!unique || !seen.has(candidate.name.kanji + candidate.name.hiragana)) {
          p = candidate;
          break;
        }
      }
      if (!p) fail(`could not find ${count} different names with these options; ask for fewer, or set unique: false`);
      seen.add(p.name.kanji + p.name.hiragana);
      if (p.gender === "female") women++;
      out.push(p);
    }
    return out;
  }

  /** A family: two parents and their children sharing one family name, with no given name twice and birth years that fit. */
  function family(options: FamilyOptions = {}): Family {
    const random = createRandom(options.seed);
    const kids = options.children ?? 2;
    if (!Number.isInteger(kids) || kids < 0 || kids > 12) fail(`children must be 0 to 12; got ${kids}`);
    const surname = pick(surnamePool(options), random);
    const childRange = range(options.era || options.decade !== undefined || options.born ? options : { born: { from: 1985, to: 2020 } });
    const used = new Set<string>();
    const unique = (o: PersonOptions, gender: "male" | "female") => {
      for (let tries = 0; tries < 100; tries++) {
        const p = makePerson(o, random, gender, surname);
        if (!used.has(p.given.kanji) && !used.has(p.given.hiragana)) {
          used.add(p.given.kanji);
          used.add(p.given.hiragana);
          return p;
        }
      }
      return fail("could not find different given names for this family");
    };
    const children = Array.from({ length: kids }, () => { const g = genderFor({ gender: options.gender }, random); return unique({ ...options, born: childRange, era: undefined, decade: undefined }, g === "unisex" ? (random() < 0.5 ? "female" : "male") : g); });
    const firstChild = Math.min(...children.map((c) => c.birthYear), childRange.to);
    const parentRange = { from: firstChild - 38, to: firstChild - 22 };
    const parents = [unique({ ...options, born: parentRange, era: undefined, decade: undefined, gender: "male" }, "male"), unique({ ...options, born: parentRange, era: undefined, decade: undefined, gender: "female" }, "female")];
    return { family: parents[0]!.family, parents, children: children.sort((a, b) => a.birthDate.localeCompare(b.birthDate)) };
  }

  /** A family name, picked by how common it is. */
  function surname(options: PersonOptions = {}): NamePart {
    return namePart(pick(surnamePool(options), createRandom(options.seed)));
  }
  /** Several family names, never the same twice. */
  function surnames(options: PersonOptions & { count?: number } = {}): NamePart[] {
    const random = createRandom(options.seed);
    return distinct(options.count ?? 10, surnamePool(options), random).map(namePart);
  }
  /** A given name, picked by how common it is for the gender and era asked for. */
  function given(options: PersonOptions = {}): GivenName {
    const random = createRandom(options.seed);
    return givenName(pick(givenPool(options, options.gender === "any" || !options.gender ? "any" : options.gender), random));
  }
  /** Several given names, never the same twice. */
  function givens(options: PersonOptions & { count?: number } = {}): GivenName[] {
    const random = createRandom(options.seed);
    const p = givenPool(options, options.gender ?? "any");
    return distinct(options.count ?? 10, p, random).map(givenName);
  }
  /** `count` different names: drawn by weight, then, when draws keep repeating, the next most common ones not yet drawn. */
  function distinct(count: number, p: { entries: Entry[]; cumulative: Float64Array }, random: Random): Entry[] {
    if (!Number.isInteger(count) || count < 0) fail(`count must be a whole number, 0 or more; got ${count}`);
    if (p.entries.length < count) fail(`only ${p.entries.length} different names fit these options`);
    const out = new Set<Entry>();
    for (let tries = 0; out.size < count && tries < count * 20 + 50; tries++) out.add(pick(p, random));
    if (out.size < count) for (const e of [...p.entries].sort((a, b) => b.count - a.count)) if (out.size < count) out.add(e);
    return [...out];
  }

  // ---------- lookups ----------
  /** Reading in hiragana for kana or romaji input; null when it is neither. */
  function readingOf(text: string): string | null {
    const t = text.trim();
    if (isKana(t.replace(/\s/g, ""))) return toHiragana(t.replace(/\s/g, ""));
    if (/^[a-zA-ZÀ-ſ' -]+$/.test(t)) return fromRomaji(t);
    return null;
  }
  const spelling = (e: Entry): Spelling => ({ kanji: e.kanji, hiragana: e.kana, romaji: capitalize(toRomaji(e.pieces ?? [e.kana])), kind: e.kind, ...(e.kind === "given" ? { gender: genderOf(e) } : {}), count: e.count });
  /**
   * Every way of writing a name, found by its reading in kana or romaji ("Haruto", "はると", "Satou" and "Satoh" all work), most common first.
   * `kind` limits it to family or given names.
   */
  function waysToWrite(reading: string, options: { kind?: "family" | "given" } = {}): Spelling[] {
    const kana = readingOf(reading);
    const key = /[a-z]/i.test(reading) ? romajiKey(reading) : null;
    const { surnames: s, given: g } = data();
    const all = options.kind === "family" ? s : options.kind === "given" ? g : [...s, ...g];
    return all.filter((e) => (kana !== null && e.kana === kana) || (key !== null && romajiKey(toRomaji(e.pieces ?? [e.kana], "ascii")) === key)).sort((a, b) => b.count - a.count).map(spelling);
  }
  /** Every reading of a name as written (林 → はやし, りん…), most common first. */
  function readingsOf(written: string, options: { kind?: "family" | "given" } = {}): Spelling[] {
    const { surnames: s, given: g } = data();
    const all = options.kind === "family" ? s : options.kind === "given" ? g : [...s, ...g];
    return all.filter((e) => e.kanji === written.trim()).sort((a, b) => b.count - a.count).map(spelling);
  }
  /** Names whose kanji, kana, romaji or kanji meanings contain the query, most common first. */
  function search(query: string, options: { kind?: "family" | "given"; gender?: GenderOption; limit?: number } = {}): Array<NamePart | GivenName> {
    const q = query.trim();
    if (!q) return [];
    const kana = readingOf(q);
    const key = /[a-z]/i.test(q) ? romajiKey(q) : null;
    const lower = q.toLowerCase();
    const { surnames: s, given: g, kanji } = data();
    const all = options.kind === "family" ? s : options.kind === "given" ? g : [...s, ...g];
    const hits = all.filter((e) => {
      if (options.gender && options.gender !== "any" && e.kind === "given" && genderOf(e) !== options.gender) return false;
      if (e.kanji.includes(q) || (kana && e.kana.includes(kana))) return true;
      if (key && romajiKey(toRomaji(e.pieces ?? [e.kana], "ascii")).includes(key)) return true;
      return /^[a-z ]{3,}$/.test(lower) && [...e.kanji].some((ch) => new RegExp(`\\b${lower}`).test(kanji.get(ch)?.meaning.toLowerCase() ?? ""));
    });
    return hits.sort((a, b) => b.count - a.count).slice(0, options.limit ?? 100).map((e) => (e.kind === "given" ? givenName(e) : namePart(e)));
  }
  /** What the data holds about one kanji: its meaning, strokes, list and the readings real names give it. */
  function kanjiInfo(ch: string): { char: string; meaning: string; strokes: number | null; list: KanjiList; nameReadings: Array<{ reading: string; count: number }> } | null {
    const row = data().kanji.get(ch);
    if (!row && kanjiList(ch) === "other") return null;
    return { char: ch, meaning: row?.meaning ?? "", strokes: row?.strokes ?? null, list: kanjiList(ch), nameReadings: (row?.readings ?? []).map(([reading, count]) => ({ reading, count })) };
  }

  // ---------- handling real names ----------
  /** Splits a full name with no space (山田太郎) into family and given name, by the family names the data knows. With the reading too it is surer. */
  function splitName(full: string, reading?: string): { family: string; given: string; familyReading?: string; givenReading?: string; confidence: number } | null {
    const text = full.replace(/[\s\u3000]+/g, " ").trim();
    if (text.includes(" ")) {
      const [a, ...rest] = text.split(" ");
      return { family: a!, given: rest.join(""), confidence: 1 };
    }
    const kana = reading ? toHiragana(reading.replace(/[\s\u3000]/g, "")) : null;
    const chars = [...text];
    const { surnames: s, given: g } = data();
    const options: Array<{ k: number; score: number; fr?: string; gr?: string }> = [];
    for (let k = 1; k < chars.length; k++) {
      const fam = chars.slice(0, k).join("");
      const giv = chars.slice(k).join("");
      let famHits = s.filter((e) => e.kanji === fam);
      let givHits = g.filter((e) => e.kanji === giv);
      if (kana) {
        famHits = famHits.filter((e) => kana.startsWith(e.kana));
        givHits = givHits.filter((e) => famHits.some((f) => f.kana + e.kana === kana) || (famHits.length === 0 && kana.endsWith(e.kana)));
      }
      const fc = famHits.reduce((n, e) => n + e.count, 0);
      const gc = givHits.reduce((n, e) => n + e.count, 0);
      const score = (fc ? Math.log(1 + fc) * 2 : 0) + (gc ? Math.log(1 + gc) : 0);
      if (score > 0) {
        const fr = famHits.sort((a, b) => b.count - a.count)[0]?.kana;
        options.push({ k, score, fr, gr: kana && fr ? kana.slice(fr.length) : givHits.sort((a, b) => b.count - a.count)[0]?.kana });
      }
    }
    if (!options.length) {
      if (chars.length < 2) return null;
      const k = chars.length >= 4 ? 2 : 1;
      return { family: chars.slice(0, k).join(""), given: chars.slice(k).join(""), confidence: 0.2 };
    }
    options.sort((a, b) => b.score - a.score);
    const best = options[0]!;
    const total = options.reduce((n, o) => n + o.score, 0);
    return { family: chars.slice(0, best.k).join(""), given: chars.slice(best.k).join(""), ...(best.fr ? { familyReading: best.fr } : {}), ...(best.gr ? { givenReading: best.gr } : {}), confidence: Math.round((best.score / total) * (options.length === 1 && best.score > 3 ? 1 : 0.9) * 100) / 100 };
  }

  /**
   * Does this furigana fit this name? "known" when real people write the name so; "plausible" when every kanji can take its share of the reading
   * from readings the kanji has; "unlikely" otherwise. Name readings are free in Japan, so "unlikely" is a warning, never a rejection.
   */
  function checkReading(written: string, furigana: string, kind?: "family" | "given"): { verdict: "known" | "plausible" | "unlikely"; parts: Array<{ char: string; reading: string }> | null } {
    const kana = toHiragana(furigana.replace(/[\s\u3000]/g, ""));
    const text = written.replace(/[\s\u3000]/g, "");
    const { surnames: s, given: g, kanji } = data();
    const pool = kind === "family" ? s : kind === "given" ? g : [...s, ...g];
    const known = pool.find((e) => e.kanji === text && e.kana === kana);
    if (known) return { verdict: "known", parts: known.pieces ? [...known.kanji].map((char, i) => ({ char, reading: known.pieces![i]! })) : null };
    const chars = [...text];
    const readings = (ch: string, prev?: string): string[] => {
      if (ch === "々" && prev) return readings(prev);
      if (!isKanjiChar(ch)) return [toHiragana(ch)];
      const row = kanji.get(ch);
      const base = [...(row?.readings.map(([r]) => r) ?? []), ...(row?.kun ?? [])];
      const out = new Set<string>();
      for (const r of base) {
        out.add(r);
        const voiced = "かきくけこさしすせそたちつてとはひふへほ".includes(r[0]!) ? String.fromCharCode(r.charCodeAt(0) + 1) + r.slice(1) : null;
        if (voiced) out.add(voiced);
        if (r.length > 1 && "つくちき".includes(r[r.length - 1]!)) out.add(r.slice(0, -1) + "っ");
      }
      return [...out];
    };
    const walk = (i: number, p: number): string[] | null => {
      if (i === chars.length) return p === kana.length ? [] : null;
      for (const r of readings(chars[i]!, chars[i - 1]).sort((a, b) => b.length - a.length)) {
        if (!kana.startsWith(r, p)) continue;
        const rest = walk(i + 1, p + r.length);
        if (rest) return [r, ...rest];
      }
      return null;
    };
    const found = walk(0, 0);
    return found ? { verdict: "plausible", parts: chars.map((char, i) => ({ char, reading: found[i]! })) } : { verdict: "unlikely", parts: null };
  }

  /** Names that are hard for forms and databases, all real: old kanji forms, kana-only names, one-kanji and long names, 々, ヶ, n', long vowels. */
  function edgeCases(): Array<{ case: string; name: NamePart | GivenName }> {
    const { surnames: s, given: g } = data();
    const first = (list: Entry[], test: (e: Entry) => boolean) => list.filter(test).sort((a, b) => b.count - a.count)[0];
    const old = new Set([...VARIANTS].filter((_, i) => i % 2 === 0));
    const cases: Array<[string, Entry | undefined]> = [
      ["an old or variant kanji form (異体字), which many systems cannot store or match", first(s, (e) => [...e.kanji].some((ch) => old.has(ch)))],
      ["a kanji outside the jōyō and jinmeiyō lists, which a family name may keep", first(s, (e) => [...e.kanji].some((ch) => kanjiList(ch) === "other"))],
      ["a one-kanji family name", first(s, (e) => [...e.kanji].length === 1)],
      ["a family name of four or more kanji", first(s, (e) => [...e.kanji].length >= 4)],
      ["the repeat mark 々", first(s, (e) => e.kanji.includes("々"))],
      ["a small ヶ or ノ inside a family name", first(s, (e) => /[ヶノ之]/.test(e.kanji))],
      ["a given name in hiragana only", first(g, (e) => isKana(e.kanji) && e.kanji === e.kana)],
      ["a given name in katakana only", first(g, (e) => isKana(e.kanji) && e.kanji !== e.kana)],
      ["a long reading on one kanji", first(g, (e) => [...e.kanji].length === 1 && e.kana.length >= 4)],
      ["a reading that needs an apostrophe in romaji (Jun'ichi)", first(g, (e) => toRomaji(e.pieces ?? [e.kana]).includes("'"))],
      ["a long vowel at the start (Ō)", first(s, (e) => /^ō/.test(toRomaji(e.pieces ?? [e.kana])))],
      ["a doubled consonant (っ)", first(s, (e) => e.kana.includes("っ"))],
      ["m before b, m or p in a passport (HOMMA, NAMBA)", first(s, (e) => /M[BMP]/.test(toRomaji(e.pieces ?? [e.kana], "passport")))],
      ["a given name of three kanji", first(g, (e) => [...e.kanji].length === 3)],
      ["a unisex given name", first(g, (e) => genderOf(e) === "unisex")],
      ["one written form with several readings", first(g, (e) => g.filter((x) => x.kanji === e.kanji).length >= 4)],
      ["a reading written many ways", first(g, (e) => g.filter((x) => x.kana === e.kana).length >= 10)],
      ["the longest reading", [...s, ...g].sort((a, b) => b.kana.length - a.kana.length)[0]],
    ];
    return cases.filter((c): c is [string, Entry] => c[1] !== undefined).map(([label, e]) => ({ case: label, name: e.kind === "given" ? givenName(e) : namePart(e) }));
  }

  /** Counts of what is loaded. */
  function stats(): Stats {
    const { surnames: s, given: g, kanji } = data();
    return {
      familyNames: s.length,
      givenNames: g.length,
      maleNames: g.filter((e) => genderOf(e) === "male").length,
      femaleNames: g.filter((e) => genderOf(e) === "female").length,
      unisexNames: g.filter((e) => genderOf(e) === "unisex").length,
      readings: new Set([...s, ...g].map((e) => e.kana)).size,
      kanji: kanji.size,
      themes: [...THEME_KEYS],
      familyNameCoverage: Math.round((s.reduce((n, e) => n + e.count, 0) / PEOPLE) * 10000) / 10000,
    };
  }

  return { person, personStream, people, family, surname, surnames, given, givens, waysToWrite, readingsOf, search, kanjiInfo, kanjiList, splitName, checkReading, edgeCases, stats };
}

export type Nanori = ReturnType<typeof createNanori>;
