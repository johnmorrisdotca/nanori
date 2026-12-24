/** The generator and the lookups over one set of data (the small core, or the full set). */
import { DECADE_PEOPLE, FIRST_DECADE, GIVEN_ONLY_THEMES, JINMEIYO, JOYO, THEME_KEYS } from "./data/lists.ts";
import { DATASET_VERSION } from "./data/version.ts";
import { isKana, isKanjiChar, normalizeKana, toHalfWidthKatakana, toHiragana, toKatakana } from "./kana.ts";
import { createRandom, pickWeighted, type Random } from "./random.ts";
import { capitalize, toRomaji } from "./romaji.ts";
import { withoutSelectors } from "./selectors.ts";
import type { Era, Family, FamilyOptions, FullName, GenderOption, GivenName, KanjiList, KanjiPart, NamePart, PeopleOptions, Person, PersonOptions, PickOptions, Region, Theme } from "./types.ts";
import { fail, freeze, list, num, themeBits, unpackHashes, writtenKey, nameHash, type Data, type DataSources, type Entry, type KanjiRow, type LegacyPick } from "./entries.ts";
import { famousKey } from "./famous-variants.ts";
import { makeLookups } from "./lookups.ts";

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
 * The days of each era that `era` takes, as the government lists them: the first day and the last day, both inclusive, as YYYY-MM-DD.
 * An emperor's last day is also his successor's first (1912-07-30, 1926-12-25), so those two days belong to both eras. Reiwa is open:
 * its `to` is null, and it runs through `today`.
 *
 * @example
 * ```ts
 * import { ERAS } from "@johnmorrisdotca/nanori";
 *
 * console.log(ERAS.showa, ERAS.reiwa);
 * ```
 */
export const ERAS: Readonly<Record<Era, { readonly from: string; readonly to: string | null }>> = Object.freeze({
  meiji: Object.freeze({ from: "1868-10-23", to: "1912-07-30" }),
  taisho: Object.freeze({ from: "1912-07-30", to: "1926-12-25" }),
  showa: Object.freeze({ from: "1926-12-25", to: "1989-01-07" }),
  heisei: Object.freeze({ from: "1989-01-08", to: "2019-04-30" }),
  reiwa: Object.freeze({ from: "2019-05-01", to: null }),
});
const DEFAULT_BORN = { from: 1950, to: 2007 };
const DECADE_COUNT = 17;
const LAST_YEAR = FIRST_DECADE + DECADE_COUNT * 10 - 1;

/** Makes the whole API over one data set. Parsing waits for the first call. */
export function createNanori(load: () => DataSources) {
  let parsed: Data | null = null;
  const data = () => {
    if (parsed) return parsed;
    const src = load();
    const surnames = src.surnames.flatMap((text) =>
      text.split("\n").filter(Boolean).map((line): Entry => {
        const [kanji, reading, count, regions, themes] = line.split("|");
        return { kind: "family", kanji: kanji!, pieces: reading!.includes(".") ? reading!.split(".") : null, kana: normalizeKana(reading!.replace(/\./g, "")), count: num(count), m: 0, f: 0, decades: [], regions: list(regions, 9), themes: themeBits(themes), item: -1 };
      }),
    );
    const given = src.given.flatMap((text) =>
      text.split("\n").filter(Boolean).map((line): Entry => {
        const [kanji, reading, m, f, decades, themes, sex] = line.split("|");
        const male = num(m);
        const female = num(f);
        const byDecade = list(decades, DECADE_COUNT);
        return { kind: "given", kanji: kanji!, pieces: reading!.includes(".") ? reading!.split(".") : null, kana: normalizeKana(reading!.replace(/\./g, "")), count: byDecade.reduce((a, b) => a + b, 0), m: male, f: female, decades: byDecade, regions: [], themes: themeBits(themes), item: sex === "m" ? 1 : sex === "f" ? 0 : sex === "u" ? 0.5 : -1 };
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
    parsed = { surnames, given, kanji, famous: unpackHashes(src.famous ?? [], new Set()) };
    return parsed;
  };

  // ---------- the official lists ----------
  /** Which list a kanji is on: "joyo" (常用漢字), "jinmeiyo" (人名用漢字) or "other". Kana and 々 are always allowed and count as "joyo". */
  function kanjiList(char: string): KanjiList {
    const ch = withoutSelectors(char);
    if ([...ch].length !== 1) return "other";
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
    if (!g) {
      g = freeze({ ...makePart(entry), kind: "given", gender: genderOf(entry), maleShare: Math.round(maleShare(entry) * 1000) / 1000 });
      madeGiven.set(entry, g);
    }
    return g;
  }

  // ---------- dates ----------
  // Days are counted from 1970-01-01 in the proleptic Gregorian calendar; a calendar day is the same on every machine.
  const DAY = 86_400_000;
  const dayOf = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d) / DAY;
  const dateOf = (day: number) => {
    const t = new Date(day * DAY);
    return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
  };
  const parseDay = (text: string, what: string) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
    const day = m ? dayOf(Number(m[1]), Number(m[2]), Number(m[3])) : NaN;
    const back = Number.isNaN(day) ? null : dateOf(day);
    if (!m || !back || back.y !== Number(m[1]) || back.m !== Number(m[2]) || back.d !== Number(m[3])) fail(`${what} is not a date in YYYY-MM-DD: ${text}`);
    return day;
  };
  // A Date is read as the calendar day it is in Japan (UTC+9, which has no summer time), so a seed gives the same ages on every machine.
  function todayOf(o: PersonOptions): number {
    const t = o.today;
    if (typeof t === "string") return parseDay(t, "today");
    const date = t === undefined ? new Date() : t;
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) fail(`today must be a Date or a YYYY-MM-DD string; got ${String(t)}`);
    return Math.floor((date.getTime() + 9 * 3_600_000) / DAY);
  }
  /** The years asked for, as the first and last day (both inclusive, the last no later than today) and their years. */
  interface Span {
    fromDay: number;
    toDay: number;
    from: number;
    to: number;
  }
  function span(o: PersonOptions, today: number): Span {
    let fromDay: number;
    let toDay: number;
    if (o.era !== undefined) {
      const era = Object.hasOwn(ERAS, o.era) ? ERAS[o.era] : fail(`unknown era "${String(o.era)}"; use meiji, taisho, showa, heisei or reiwa`);
      fromDay = parseDay(era.from, "era");
      toDay = era.to === null ? today : parseDay(era.to, "era");
    } else if (o.decade !== undefined) {
      if (!Number.isInteger(o.decade) || o.decade % 10 !== 0) fail(`decade must be a year ending in 0, such as 1950; got ${String(o.decade)}`);
      fromDay = dayOf(o.decade, 1, 1);
      toDay = dayOf(o.decade + 9, 12, 31);
    } else if (o.born !== undefined) {
      const { from, to } = o.born ?? {};
      if (!Number.isInteger(from) || !Number.isInteger(to)) fail(`born.from and born.to must be whole years; got ${String(from)} and ${String(to)}`);
      if (from! > to!) fail("born.from must not be after born.to");
      fromDay = dayOf(from!, 1, 1);
      toDay = dayOf(to!, 12, 31);
    } else {
      fromDay = dayOf(DEFAULT_BORN.from, 1, 1);
      toDay = dayOf(DEFAULT_BORN.to, 12, 31);
    }
    toDay = Math.min(toDay, today);
    if (fromDay > toDay) {
      const t = dateOf(today);
      fail(`no birth date is possible: the years asked for start after today (${t.y}-${String(t.m).padStart(2, "0")}-${String(t.d).padStart(2, "0")})`);
    }
    return { fromDay, toDay, from: dateOf(fromDay).y, to: dateOf(toDay).y };
  }

  // ---------- options ----------
  /** Every option is checked before any pool is looked up, so a wrong value fails the same way every time. */
  function check(o: PersonOptions & { count?: number; femaleShare?: number; unique?: unknown; children?: number }): void {
    if (o === null || typeof o !== "object") fail("options must be an object");
    if (o.datasetVersion !== undefined && o.datasetVersion !== DATASET_VERSION) fail(`expected datasetVersion ${DATASET_VERSION}; got ${String(o.datasetVersion)}`);
    if (o.length !== undefined && !(Number.isInteger(o.length) && o.length >= 1 && o.length <= 5)) fail(`length must be 1 to 5; got ${String(o.length)}`);
    if (o.themes !== undefined) {
      if (!Array.isArray(o.themes)) fail("themes must be an array");
      for (const t of o.themes) if (!(THEME_KEYS as readonly string[]).includes(t)) fail(`unknown theme "${String(t)}"; the themes are ${THEME_KEYS.join(", ")}`);
    }
    if (o.rarity !== undefined && !["common", "mixed", "rare"].includes(o.rarity)) fail(`rarity must be common, mixed or rare; got "${String(o.rarity)}"`);
    if (o.region !== undefined && !REGIONS.includes(o.region)) fail(`unknown region "${String(o.region)}"; use ${REGIONS.join(", ")}`);
    if (o.gender !== undefined && !["male", "female", "unisex", "any"].includes(o.gender)) fail(`gender must be male, female, unisex or any; got "${String(o.gender)}"`);
    if (o.widen !== undefined && typeof o.widen !== "boolean") fail(`widen must be true or false; got ${String(o.widen)}`);
    if (o.avoidFamous !== undefined && typeof o.avoidFamous !== "boolean") fail(`avoidFamous must be true or false; got ${String(o.avoidFamous)}`);
    if (o.exclude !== undefined && (!Array.isArray(o.exclude) || o.exclude.some((n) => typeof n !== "string"))) fail("exclude must be an array of names");
    if (o.unique !== undefined && o.unique !== true && o.unique !== false && o.unique !== "written") fail(`unique must be true, false or "written"; got ${String(o.unique)}`);
    span(o, todayOf(o));
  }

  // ---------- pools ----------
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
  function filterBasic(entries: Entry[], o: PickOptions & LegacyPick): Entry[] {
    const wanted = o.themes?.length ? o.themes.reduce((bits, t) => bits | (1 << THEME_KEYS.indexOf(t)), 0) : 0;
    return entries.filter((e) => (o.length === undefined || (o.legacy ? [...e.kanji].filter(isKanjiChar).length : [...e.kanji].length) === o.length) && (!wanted || e.themes & wanted));
  }
  function rarityWeights(weights: number[], rarity: PickOptions["rarity"] = "common"): number[] {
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
    w = rarityWeights(w.filter((x) => x > 0), rarity);
    const final = kept.filter((_, i) => w[i]! > 0);
    const weights = w.filter((x) => x > 0);
    const cumulative = new Float64Array(weights.length);
    let run = 0;
    for (const [i, x] of weights.entries()) {
      run += x;
      cumulative[i] = run;
    }
    p = { entries: final, cumulative };
    pools.set(key, p);
    return p;
  }
  function surnamePool(o: PersonOptions & LegacyPick) {
    const r = o.region === undefined ? -1 : REGIONS.indexOf(o.region);
    const key = `s|${r}|${o.rarity}|${o.length}|${o.themes?.join(",")}|${o.legacy}`;
    return pool(key, () => filterBasic(data().surnames, o), (e) => (r < 0 ? e.count : e.regions[r]!), o.rarity);
  }
  // in a full name, a theme only a given name can have asks nothing of the family name
  const forFamily = (o: PersonOptions & LegacyPick) => ({ ...o, themes: o.themes?.filter((t) => !GIVEN_ONLY_THEMES.includes(t)) });
  function givenPool(o: PersonOptions & LegacyPick, gender: GenderOption, years: Span) {
    const { from, to } = years;
    // widen the years until there are names: few notable people were born after 2010
    for (let widen = 0; widen <= (o.widen === false ? 0 : 60); widen += 10) {
      const last = widen + 10 > (o.widen === false ? 0 : 60);
      const lo = Math.max(FIRST_DECADE, from - widen);
      const hi = Math.min(LAST_YEAR, to + widen);
      const key = `g|${gender}|${lo}|${hi}|${widen > 0}|${o.rarity}|${o.length}|${o.themes?.join(",")}|${o.legacy}`;
      const p = pool(key, () => filterBasic(data().given, o), (e) => {
        const base = widen ? eraWeight(e, lo, hi) * typicality(e, lo, hi) : eraWeight(e, lo, hi);
        const share = maleShare(e);
        if (o.legacy && gender !== "any" && genderOf(e) !== gender) return 0;
        if (gender === "male") return share > 0.5 ? base * share : 0;
        if (gender === "female") return share < 0.5 ? base * (1 - share) : 0;
        if (gender === "unisex") return share > 0.2 && share < 0.8 ? base : 0;
        return base;
      }, o.rarity);
      // stop once the years hold enough people to give a fair spread of names (2,000 or more), or when asked not to widen
      let born = 0;
      for (let d = decadeIndex(lo); d <= decadeIndex(hi); d++) born += DECADE_PEOPLE[d] ?? 0;
      if ((p.entries.length && born >= 2000) || (last && (p.entries.length || o.legacy))) return { ...p, from: lo, to: hi };
    }
    return fail(o.widen === false ? "no given name has bearers born in these years; leave widen on to take names from the nearest decades" : "no given name fits these options");
  }
  const pick = (p: { entries: Entry[]; cumulative: Float64Array }, random: Random) => {
    if (!p.entries.length) fail("no name fits these options");
    return p.entries[pickWeighted(p.cumulative, random)]!;
  };

  // ---------- people ----------
  // The decade by how many of the name's bearers were born in it and how many of its days are in the span, then a day in both, evenly.
  function birth(entry: Entry, years: Span, random: Random, today: number) {
    const fit = eraFit(entry);
    const days: number[] = [];
    const starts: number[] = [];
    const decades: number[] = [];
    for (let decade = Math.floor(years.from / 10) * 10; decade <= years.to; decade += 10) {
      const a = Math.max(years.fromDay, dayOf(decade, 1, 1));
      const b = Math.min(years.toDay, dayOf(decade + 9, 12, 31));
      starts.push(a);
      days.push(b - a + 1);
      decades.push(decadeIndex(decade));
    }
    let weights = days.map((n, i) => (fit[decades[i]!] ?? 0) * n);
    // no bearer born in the span (a name taken from the nearest decades): any day in it
    if (weights.every((w) => !w)) weights = days;
    let run = 0;
    const cumulative = weights.map((w) => (run += w));
    const i = pickWeighted(cumulative, random);
    const day = starts[i]! + Math.floor(random() * days[i]!);
    const b = dateOf(day);
    const t = dateOf(today);
    const age = t.y - b.y - (t.m < b.m || (t.m === b.m && t.d < b.d) ? 1 : 0);
    return { birthYear: b.y, birthDate: `${b.y}-${String(b.m).padStart(2, "0")}-${String(b.d).padStart(2, "0")}`, age };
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
  // A name equal to a famous living person's, or one the caller excludes, is drawn again: the written name is compared, so another reading
  // of the same characters does not slip through.
  const keys = new WeakMap<Entry, string>();
  const keyOf = (e: Entry) => {
    let key = keys.get(e);
    if (key === undefined) {
      key = writtenKey(e.kanji);
      keys.set(e, key);
    }
    return key;
  };
  const fames = new WeakMap<Entry, string>();
  const fameOf = (e: Entry) => {
    let key = fames.get(e);
    if (key === undefined) {
      key = famousKey(keyOf(e));
      fames.set(e, key);
    }
    return key;
  };
  function blocked(o: PersonOptions, family: Entry, given: Entry, excluded: Set<string> | null): boolean {
    return (o.avoidFamous !== false && data().famous.has(nameHash(fameOf(family) + fameOf(given)))) || (excluded?.has(keyOf(family) + keyOf(given)) ?? false);
  }
  const excludedOf = (o: PersonOptions) => (o.exclude?.length ? new Set(o.exclude.map(writtenKey)) : null);
  /** The day ages count to and the span of birth dates, worked out once for a batch. */
  const whenOf = (o: PersonOptions) => {
    const today = todayOf(o);
    return { today, years: span(o, today) };
  };
  function makePerson(o: PersonOptions & LegacyPick, random: Random, gender: "male" | "female" | "unisex", familyEntry?: Entry, excluded = excludedOf(o), when = whenOf(o)): Person {
    const { today, years } = when;
    const gp = givenPool(o, gender, years);
    let surname = familyEntry ?? pick(surnamePool(forFamily(o)), random);
    let entry = pick(gp, random);
    for (let tries = 1; blocked(o, surname, entry, excluded); tries++) {
      if (tries >= 100) fail("every name drawn is a famous person's or an excluded one; ask for other options, or set avoidFamous: false");
      if (!familyEntry && tries % 4 === 0) surname = pick(surnamePool(forFamily(o)), random);
      entry = pick(gp, random);
    }
    const g = givenName(entry);
    const sex = gender === "unisex" ? (random() < maleShare(entry) ? "male" : "female") : gender;
    const family = namePart(surname);
    return { family, given: g, gender: sex, name: fullName(family, g), ...birth(entry, years, random, today), ...(o.region ? { region: o.region } : {}) };
  }
  const genderFor = (o: PersonOptions, random: Random): "male" | "female" | "unisex" => {
    const g = o.gender ?? "any";
    return g === "any" ? (random() < 0.5 ? "female" : "male") : g;
  };

  /** One made-up person: a real family name, a real given name that fits the gender and era, a birth date and an age. */
  function person(options: PersonOptions = {}): Person {
    check(options);
    const random = createRandom(options.seed);
    return makePerson(options, random, genderFor(options, random));
  }

  /** A seeded stream of people: each call gives the next one. Options given to a call are laid over the stream's; the seed is the stream's own. */
  function personStream(options: PersonOptions & { random?: Random } = {}): (over?: Omit<PersonOptions, "seed">) => Person {
    check(options);
    const source = options.random;
    if (source !== undefined && (typeof source !== "function" || options.seed !== undefined)) fail("random must be a function and used without seed");
    const random = source === undefined ? createRandom(options.seed) : () => {
      const n = source();
      if (typeof n !== "number" || !(n >= 0 && n < 1)) fail("random must return a number in [0, 1)");
      return n;
    };
    return (over = {}) => {
      if ((over as PersonOptions)?.seed !== undefined || (over as typeof options)?.random !== undefined) fail("a stream's seed or random function is set when the stream is made");
      const o = { ...options, ...over };
      check(o);
      return makePerson(o, random, genderFor(o, random));
    };
  }

  /** Many made-up people, by default never the same full name with the same reading twice. Fast for tens of thousands. */
  function people(options: PeopleOptions & LegacyPick = {}): Person[] {
    check(options);
    const count = options.count ?? 10;
    if (!Number.isInteger(count) || count < 0) fail(`count must be a whole number, 0 or more; got ${String(count)}`);
    const share = options.femaleShare ?? 0.5;
    if (!(typeof share === "number" && share >= 0 && share <= 1)) fail(`femaleShare must be 0 to 1; got ${String(share)}`);
    const random = createRandom(options.seed);
    // with gender "any", exactly round(count × femaleShare) women: each person is a woman with the chance the women still to place have
    // among the places left, so the order is random and the total exact
    const asked = options.gender ?? "any";
    let womenLeft = Math.round(count * share);
    const out: Person[] = [];
    const seen = new Set<string>();
    const unique = options.unique ?? true;
    const keyOf = (p: Person) => (unique === "written" ? writtenKey(p.name.kanji) : `${p.name.kanji}|${p.name.hiragana}`);
    const excluded = excludedOf(options);
    const when = whenOf(options);
    for (let i = 0; i < count; i++) {
      let gender: "male" | "female" | "unisex" = asked === "any" ? "male" : asked;
      if (asked === "any" && random() < womenLeft / (count - i)) {
        gender = "female";
        womenLeft--;
      }
      let p: Person | null = null;
      for (let tries = 0; tries < 200; tries++) {
        const candidate = makePerson(options, random, gender, undefined, excluded, when);
        if (!unique || !seen.has(keyOf(candidate))) {
          p = candidate;
          break;
        }
      }
      if (!p) fail(`could not find ${count} different names with these options; ask for fewer, or set unique: false`);
      seen.add(keyOf(p));
      out.push(p);
    }
    return out;
  }

  /** A family: two parents and their children sharing one family name, with no given name twice and birth years that fit. */
  function family(options: FamilyOptions = {}): Family {
    check(options);
    const random = createRandom(options.seed);
    const kids = options.children ?? 2;
    if (!Number.isInteger(kids) || kids < 0 || kids > 12) fail(`children must be 0 to 12; got ${String(kids)}`);
    const surname = pick(surnamePool(forFamily(options)), random);
    const childOptions: PersonOptions = options.era || options.decade !== undefined || options.born ? options : { ...options, born: { from: 1985, to: 2020 } };
    const childYears = span(childOptions, todayOf(options));
    const used = new Set<string>();
    const excluded = excludedOf(options);
    const unique = (o: PersonOptions, gender: "male" | "female" | "unisex") => {
      for (let tries = 0; tries < 100; tries++) {
        const p = makePerson(o, random, gender, surname, excluded);
        if (!used.has(p.given.kanji) && !used.has(p.given.hiragana)) {
          used.add(p.given.kanji);
          used.add(p.given.hiragana);
          return p;
        }
      }
      return fail("could not find different given names for this family");
    };
    // the children follow `gender` as person() does: "unisex" gives unisex names, "any" a boy or a girl
    const children = Array.from({ length: kids }, () => unique(childOptions, genderFor({ gender: options.gender }, random)));
    const firstChild = Math.min(...children.map((c) => c.birthYear), childYears.to);
    const parentYears = { from: firstChild - 38, to: firstChild - 22 };
    const parents = [unique({ ...options, born: parentYears, era: undefined, decade: undefined, gender: "male" }, "male"), unique({ ...options, born: parentYears, era: undefined, decade: undefined, gender: "female" }, "female")];
    return { family: parents[0]!.family, parents, children: children.sort((a, b) => a.birthDate.localeCompare(b.birthDate)) };
  }

  /** A family name, picked by how common it is. */
  function surname(options: PersonOptions = {}): NamePart {
    check(options);
    return namePart(pick(surnamePool(options), createRandom(options.seed)));
  }
  /** Several family names, never the same twice. */
  function surnames(options: PersonOptions & LegacyPick & { count?: number } = {}): NamePart[] {
    check(options);
    const random = createRandom(options.seed);
    const p = surnamePool(options);
    const count = options.count ?? 10;
    return distinct(options.legacy ? Math.min(count, p.entries.length) : count, p, random).map(namePart);
  }
  /** A given name, picked by how common it is for the gender and era asked for. */
  function given(options: PersonOptions = {}): GivenName {
    check(options);
    const random = createRandom(options.seed);
    return givenName(pick(givenPool(options, options.gender ?? "any", span(options, todayOf(options))), random));
  }
  /** Several given names, never the same twice. */
  function givens(options: PersonOptions & LegacyPick & { count?: number } = {}): GivenName[] {
    check(options);
    const random = createRandom(options.seed);
    const p = givenPool(options, options.gender ?? "any", span(options, todayOf(options)));
    const count = options.count ?? 10;
    return distinct(options.legacy ? Math.min(count, p.entries.length) : count, p, random).map(givenName);
  }
  /** `count` different names: drawn by weight, then, when draws keep repeating, the next most common ones not yet drawn. */
  function distinct(count: number, p: { entries: Entry[]; cumulative: Float64Array }, random: Random): Entry[] {
    if (!Number.isInteger(count) || count < 0) fail(`count must be a whole number, 0 or more; got ${count}`);
    if (p.entries.length < count) fail(`only ${p.entries.length} different names fit these options`);
    const out = new Set<Entry>();
    for (let tries = 0; out.size < count && tries < count * 20 + 50; tries++) out.add(pick(p, random));
    if (out.size < count) {
      for (const e of [...p.entries].sort((a, b) => b.count - a.count)) {
        out.add(e);
        if (out.size === count) break;
      }
    }
    return [...out];
  }

  const lookups = makeLookups({ data, genderOf, givenName, namePart, kanjiList });

  return { ...lookups, person, personStream, people, family, surname, surnames, given, givens, kanjiList, records: () => ({ ...data(), eraFit, genderOf }), part: (e: Entry) => (e.kind === "given" ? givenName(e) : namePart(e)) };
}

export type Nanori = ReturnType<typeof createNanori>;
