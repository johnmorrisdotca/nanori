/** Looking names up in one data set: every spelling and reading, search, splitting a full name, checking furigana and the hard cases. */
import { PEOPLE, THEME_KEYS } from "./data/lists.ts";
import { fail, VARIANT_OF, type Data, type Entry } from "./entries.ts";
import { isKana, isKanjiChar, normalizeKana, normalizeWidth, toHiragana } from "./kana.ts";
import { capitalize, fromRomaji, romajiKey, toRomaji } from "./romaji.ts";
import { characters, withoutSelectors } from "./selectors.ts";
import type { GenderOption, GivenName, KanjiList, NamePart, SplitAnalysis, SplitCandidate, SplitResult, Spelling, Stats } from "./types.ts";

// No name comes near this many characters: past it a reading is not shared out kanji by kanji, and a split is looked for only near the ends.
const LONGEST_NAME = 64;
// The most kana one character is read with in a name, rounded well up: a longer reading fits no split.
const LONGEST_READING = 12;
/** What the lookups take from the generator over the same data. */
export function makeLookups({ data, genderOf, givenName, namePart, kanjiList }: {
  data: () => Data;
  genderOf: (e: Entry) => GivenName["gender"];
  givenName: (e: Entry) => GivenName;
  namePart: (e: Entry) => NamePart;
  kanjiList: (char: string) => KanjiList;
}) {
  // ---------- lookups ----------
  /** Reading in hiragana for kana or romaji input; null when it is neither. */
  function readingOf(text: string): string | null {
    const t = normalizeWidth(text).trim();
    const kana = normalizeKana(t.replace(/\s/g, ""));
    if (isKana(kana)) return kana;
    if (/^[a-zA-ZÀ-ſ'’ -]+$/.test(t.normalize("NFC"))) return fromRomaji(t);
    return null;
  }
  // a name's plain romaji is worked out once: a search box asks again at every letter
  const keys = new WeakMap<Entry, string>();
  const keyOf = (e: Entry) => {
    let key = keys.get(e);
    if (key === undefined) {
      key = romajiKey(toRomaji(e.pieces ?? [e.kana], "ascii"));
      keys.set(e, key);
    }
    return key;
  };
  const spelling = (e: Entry): Spelling => ({ kanji: e.kanji, hiragana: e.kana, romaji: capitalize(toRomaji(e.pieces ?? [e.kana])), kind: e.kind, ...(e.kind === "given" ? { gender: genderOf(e) } : {}), count: e.count });
  /**
   * Every way of writing a name, found by its reading in kana or romaji ("Haruto", "はると", "Satou" and "Satoh" all work), most common first.
   * `kind` limits it to family or given names.
   */
  function waysToWrite(reading: string, options: { kind?: "family" | "given" } = {}): Spelling[] {
    const kana = readingOf(reading);
    const key = /[a-z]/i.test(normalizeWidth(reading)) ? romajiKey(normalizeWidth(reading)) : null;
    const { surnames: s, given: g } = data();
    const all = options.kind === "family" ? s : options.kind === "given" ? g : [...s, ...g];
    return all.filter((e) => (kana !== null && e.kana === kana) || (key !== null && keyOf(e) === key)).sort((a, b) => b.count - a.count).map(spelling);
  }
  let byWritten: Map<string, Entry[]> | undefined;
  function named(text: string, kind?: Entry["kind"]): Entry[] {
    if (!byWritten) {
      byWritten = new Map();
      const { surnames, given } = data();
      for (const e of [...surnames, ...given]) {
        const matches = byWritten.get(e.kanji);
        if (matches) matches.push(e);
        else byWritten.set(e.kanji, [e]);
      }
    }
    const matches = byWritten.get(withoutSelectors(text)) ?? [];
    return kind ? matches.filter((e) => e.kind === kind) : matches;
  }

  /** Every reading of a name as written (林 → はやし, りん…), most common first. */
  function readingsOf(written: string, options: { kind?: "family" | "given" } = {}): Spelling[] {
    return [...named(normalizeWidth(written).trim(), options.kind)].sort((a, b) => b.count - a.count).map(spelling);
  }
  /** Names whose kanji, kana, romaji or kanji meanings contain the query, most common first. */
  function search(query: string, options: { kind?: "family" | "given"; gender?: GenderOption; limit?: number } = {}): Array<NamePart | GivenName> {
    const q = withoutSelectors(normalizeWidth(query)).trim();
    const limit = options.limit ?? 100;
    if (limit !== Infinity && !(Number.isInteger(limit) && limit >= 0)) fail(`limit must be a whole number, 0 or more; got ${String(limit)}`);
    if (!q) return [];
    const kana = readingOf(q);
    const key = /[a-z]/i.test(q) ? romajiKey(q) : null;
    const lower = q.toLowerCase();
    const { surnames: s, given: g, kanji } = data();
    const all = options.kind === "family" ? s : options.kind === "given" ? g : [...s, ...g];
    // an English word of a kanji's meaning; no meaning is longer than a few words, and a very long query is no regular expression
    const word = /^[a-z ]{3,64}$/.test(lower) ? new RegExp(`\\b${lower}`) : null;
    const hits = all.filter((e) => {
      if (options.gender && options.gender !== "any" && e.kind === "given" && genderOf(e) !== options.gender) return false;
      if (e.kanji.includes(q) || (kana && e.kana.includes(kana))) return true;
      if (key && keyOf(e).includes(key)) return true;
      return word !== null && [...e.kanji].some((ch) => word.test(kanji.get(ch)?.meaning.toLowerCase() ?? ""));
    });
    return hits.sort((a, b) => b.count - a.count).slice(0, limit).map((e) => (e.kind === "given" ? givenName(e) : namePart(e)));
  }
  /** What the data holds about one kanji: its meaning, strokes, list and the readings real names give it. */
  function kanjiInfo(char: string): { char: string; meaning: string; strokes: number | null; list: KanjiList; nameReadings: Array<{ reading: string; count: number }> } | null {
    const ch = withoutSelectors(char);
    const row = data().kanji.get(ch);
    if (!row && kanjiList(ch) === "other") return null;
    return { char: ch, meaning: row?.meaning ?? "", strokes: row?.strokes ?? null, list: kanjiList(ch), nameReadings: (row?.readings ?? []).map(([reading, count]) => ({ reading, count })) };
  }

  // ---------- handling real names ----------
  const NAME_TEXT = /^[々〆ヶヵノ之ー\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]+$/u;
  function splitNameCandidates(full: string, reading?: string): SplitAnalysis {
    const text = normalizeWidth(full).replace(/\s+/g, " ").trim();
    const kana = reading === undefined ? null : normalizeKana(reading.replace(/\s/g, ""));
    if (!text) return { best: null, candidates: [], abstention: "too-short" };
    if (!NAME_TEXT.test(withoutSelectors(text).replace(/ /g, "")) || (kana !== null && !isKana(kana))) {
      return { best: null, candidates: [], abstention: "invalid-input" };
    }
    const chars = characters(text);
    if (chars.length < 2) return { best: null, candidates: [], abstention: "too-short" };
    const separator = text.includes(" ");

    // a part the data does not have as written is looked up with its old forms as the new (黑田 as 黒田); the answer keeps what was written
    const hasOld = chars.some((ch) => VARIANT_OF.has(withoutSelectors(ch)));
    const asFound = (part: string, partKind: Entry["kind"]) => (!hasOld || named(part, partKind).length ? part : [...withoutSelectors(part)].map((ch) => VARIANT_OF.get(ch) ?? ch).join(""));

    function inspect(family: string, given: string) {
      const familyAs = asFound(family, "family");
      const givenAs = asFound(given, "given");
      const families = named(familyAs, "family");
      const givens = named(givenAs, "given");
      const familyCount = families.reduce((n, e) => n + e.count, 0);
      const givenCount = givens.reduce((n, e) => n + e.count, 0);
      const evidence = { separator, familyCount, givenCount };
      const weight = 2 * Math.log1p(familyCount) + Math.log1p(givenCount);
      const both = familyCount > 0 && givenCount > 0;
      const result: SplitCandidate = { family, given, evidence, confidence: 0 };
      if (kana === null || (!weight && !separator)) {
        if (kana === null && !separator) {
          const fr = families.sort((a, b) => b.count - a.count)[0]?.kana;
          const gr = givens.sort((a, b) => b.count - a.count)[0]?.kana;
          if (fr) result.familyReading = fr;
          if (gr) result.givenReading = gr;
        }
        return { result, weight, both, rank: 0 };
      }
      result.reading = "mismatch";
      let rank = 0;
      const fits = chars.length <= LONGEST_NAME && kana.length <= chars.length * LONGEST_READING;
      for (let cut = 1; fits && cut < kana.length; cut++) {
        const fr = kana.slice(0, cut);
        const fv = checkReading(familyAs, fr, "family").verdict;
        if (fv !== "known" && fv !== "plausible") continue;
        const gr = kana.slice(cut);
        const gv = checkReading(givenAs, gr, "given").verdict;
        if (gv !== "known" && gv !== "plausible") continue;
        const next = 1 + Number(fv === "known") + Number(gv === "known");
        if (next <= rank) continue;
        rank = next;
        result.familyReading = fr;
        result.givenReading = gr;
        result.reading = rank === 3 ? "known" : "plausible";
        if (rank === 3) break;
      }
      return { result, weight, both, rank };
    }

    const ranked: ReturnType<typeof inspect>[] = [];
    if (separator) {
      const cut = text.indexOf(" ");
      ranked.push(inspect(text.slice(0, cut), text.slice(cut + 1).replace(/ /g, "")));
    } else {
      for (let cut = 1; cut < chars.length; cut++) {
        // a family or given name in the data has at most five characters
        if (chars.length > LONGEST_NAME && cut > 5 && chars.length - cut > 5) continue;
        const option = inspect(chars.slice(0, cut).join(""), chars.slice(cut).join(""));
        if (option.weight || option.rank) ranked.push(option);
      }
    }
    ranked.sort((a, b) => b.rank - a.rank || Number(b.both) - Number(a.both) || b.weight - a.weight);
    const first = ranked[0];
    const comparable = ranked.filter((row) => row.rank === first?.rank && row.both === first?.both);
    const total = comparable.reduce((sum, row) => sum + (row.weight || 1), 0);
    for (const row of ranked) {
      const share = separator ? 1 : comparable.includes(row) ?
        Math.round(((row.weight || 1) / total) * (comparable.length === 1 && row.weight > 3 ? 1 : 0.9) * 100) / 100 : 0;
      const cap = row.result.reading === "mismatch" ? 0.5 : row.result.reading === "plausible" ? 0.9 : 1;
      row.result.confidence = Math.min(share, cap);
    }
    const candidates = ranked.map((row) => row.result);
    let abstention: SplitAnalysis["abstention"] = null;
    if (!first) abstention = "insufficient-evidence";
    else if (kana !== null && !first.rank) abstention = "reading-mismatch";
    else if (!separator && !first.both) abstention = "insufficient-evidence";
    else if (comparable[1] && comparable[1].weight >= 0.85 * first.weight) abstention = "ambiguous";
    return { best: abstention ? null : first!.result, candidates, abstention };
  }

  /** The first ranked split, with the historical length guess when there is no evidence. */
  function splitName(full: string, reading?: string): SplitResult | null {
    const { candidates, abstention } = splitNameCandidates(full, reading);
    const first = candidates[0];
    if (first) {
      const { evidence: _evidence, ...result } = first;
      return result;
    }
    if (abstention === "invalid-input" || abstention === "too-short") return null;
    const chars = characters(normalizeWidth(full).trim());
    const cut = chars.length >= 4 ? 2 : 1;
    return {
      family: chars.slice(0, cut).join(""), given: chars.slice(cut).join(""), confidence: 0.2,
      ...(reading === undefined ? {} : { reading: "mismatch" }),
    };
  }

  /**
   * Does this furigana fit this name? "known" when real people write the name so; "plausible" when every kanji can take its share of the reading
   * from readings the kanji has; "unlikely" otherwise; "invalid" when the furigana is not kana or the name is not written in kanji and kana.
   * Since 26 May 2025 the family register records a reading, which must be one generally accepted for the name's characters; an unusual
   * reading can still be registered with proof that it is in use. So "unlikely" is a warning to check with the person, never a legal ruling.
   */
  function checkReading(written: string, furigana: string, kind?: "family" | "given"): { verdict: "known" | "plausible" | "unlikely" | "invalid"; parts: Array<{ char: string; reading: string }> | null } {
    const kana = normalizeKana(furigana.replace(/\s/g, ""));
    const text = withoutSelectors(normalizeWidth(written)).replace(/\s/g, "");
    if (!isKana(kana) || !NAME_TEXT.test(text)) return { verdict: "invalid", parts: null };
    const { kanji } = data();
    const known = named(text, kind).find((e) => e.kana === kana);
    if (known) return { verdict: "known", parts: known.pieces ? [...known.kanji].map((char, i) => ({ char, reading: known.pieces![i]! })) : null };
    if (isKana(text) && normalizeKana(text) === kana) return { verdict: "plausible", parts: null };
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
    // the places that lead nowhere are remembered: without that, a kanji read both X and XX is tried every way there is
    const dead = new Set<string>();
    const walk = (i: number, p: number): string[] | null => {
      if (i === chars.length) return p === kana.length ? [] : null;
      const at = `${i},${p}`;
      if (dead.has(at)) return null;
      for (const r of readings(chars[i]!, chars[i - 1]).sort((a, b) => b.length - a.length)) {
        if (!kana.startsWith(r, p)) continue;
        const rest = walk(i + 1, p + r.length);
        if (rest) return [r, ...rest];
      }
      dead.add(at);
      return null;
    };
    const found = chars.length > LONGEST_NAME ? null : walk(0, 0);
    return found ? { verdict: "plausible", parts: chars.map((char, i) => ({ char, reading: found[i]! })) } : { verdict: "unlikely", parts: null };
  }

  /** Names that are hard for forms and databases, all real: old kanji forms, kana-only names, one-kanji and long names, 々, ヶ, n', long vowels. */
  function edgeCases(): Array<{ case: string; name: NamePart | GivenName }> {
    const { surnames: s, given: g } = data();
    const first = (list: Entry[], test: (e: Entry) => boolean) => list.filter(test).sort((a, b) => b.count - a.count)[0];
    const cases: Array<[string, Entry | undefined]> = [
      ["an old or variant kanji form (異体字), which many systems cannot store or match", first(s, (e) => [...e.kanji].some((ch) => VARIANT_OF.has(ch)))],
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

  return { waysToWrite, readingsOf, search, kanjiInfo, splitName, splitNameCandidates, checkReading, edgeCases, stats };
}
