/**
 * Writes the cases the Python package must answer exactly as this TypeScript version does, into tests/cases/.
 * Each function gets at least a thousand different inputs, unusual ones among them. Run it from the repository root:
 * node python/scripts/generate-cases.ts
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import givenCore from "../../src/data/given-core.ts";
import givenMore from "../../src/data/given-more.ts";
import surnamesCore from "../../src/data/surnames-core.ts";
import surnamesMore from "../../src/data/surnames-more.ts";
import * as fixtures from "../../src/fixtures.ts";
import * as full from "../../src/full.ts";
import * as core from "../../src/index.ts";
import * as dictionary from "../../src/jmnedict.ts";
import * as tags from "../../src/tags.ts";

const out = fileURLToPath(new URL("../tests/cases/", import.meta.url));
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const random = core.createRandom("nanori-python-cases");
const int = (n: number) => Math.floor(random() * n);
const pick = <T>(list: readonly T[]): T => list[int(list.length)]!;
const chance = (p: number) => random() < p;

const rows = (...tables: string[]) => tables.flatMap((t) => t.split("\n").filter(Boolean).map((line) => line.split("|")));
const families = rows(surnamesCore, surnamesMore).map((r) => ({ kanji: r[0]!, kana: r[1]!.replace(/\./g, "") }));
const givens = rows(givenCore, givenMore).map((r) => ({ kanji: r[0]!, kana: r[1]!.replace(/\./g, "") }));

// every kind of character a form sends, and some it should not
const ALPHABET = [
  ..."あいうえおかがきぎくぐけげこごさざしじすずせぜそぞただちぢっつづてでとどなにぬねのはばぱひびぴふぶぷへべぺほぼぽまみむめもゃやゅゆょよらりるれろゎわゐゑをんゔゕゖゝゞー",
  ..."アイウエオカガキギクグシジチヂッツヅフブプャュョァィゥェォンヴヵヶヽヾヷヺ・",
  ..."ｱｲｳｶｷｸｼﾁﾂｯｬｭｮﾝﾞﾟｰｦ｡｢｣､･",
  ..."山田高橋髙﨑崎邊邉辺斎齋斉々〆佐藤一二三郎子美恵翔太葛榊𠮷𡈽丑丞龠亞亜㐂﨔神神凜凛之ノ",
  ..."abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZāīūēōâîûêôĀŌ",
  ..."ＡＢＣａｂｃ１２３！？（）　 '’-.,:;\"&<>~〜。、「」『』［］｛｝：／/_",
  "\t", "\n", "\u0085", "\u001c", "\u00a0", "\u2003", "\ufeff", "\u3099", "\u309a", "\u309b", "\u309c", "\u0304", "\u0301",
  "\ufe00", "\ufe0f", "\u{e0100}", "\u{1f600}", "\u{2000b}", "\u200b", "İ", "ſ", "ß", "K",
];
const soup = (max: number) => Array.from({ length: int(max + 1) }, () => pick(ALPHABET)).join("");
const HARD = [
  "", " ", "　", "a", "ー", "ゝ", "ゞ", "っ", "ん", "々", "あー", "サリー", "ｽｽﾞｷ", "スス\u3099キ", "スス゛キ", "ハ\u309a", "すゞき", "いすゞ", "こゝろ",
  "じゅんいち", "はんのう", "ほんま", "なんば", "せのお", "にいがた", "まつうら", "とうきょう", "おおさか", "おおの", "ゆうこ", "ちぇ", "てぃ", "とぅ", "つぁ", "ふぁ",
  "ゔぁいおりん", "でゅ", "じぇ", "しぇ", "ゐゑを", "ヷヺ", "コーヒー", "ラーメン", "Satō", "Satou", "Satoh", "SATO", "Jun'ichi", "Jun’ichi", "tchi", "matcha",
  "shinbun", "shimbun", "kekkon", "oono", "ohno", "Ōno", "hello?", "zya", "jyu", "nn", "n'", "n", "m", "mm", "xyz", "山田 太郎", "髙橋", "渡邊 明", "佐々木", "葛\u{e0100}城",
];
const reading = () => pick([() => pick(families).kana, () => pick(givens).kana, () => pick(families).kana + pick(givens).kana])();
const written = () => pick([() => pick(families).kanji, () => pick(givens).kanji, () => pick(families).kanji + pick(givens).kanji])();
function texts(count: number, more: () => string = reading): string[] {
  const set = new Set(HARD);
  while (set.size < count) {
    const kind = int(5);
    let text = kind === 0 ? soup(12) : kind === 1 ? core.toKatakana(more()) : kind === 2 ? core.toHalfWidthKatakana(more()) : more();
    if (chance(0.15)) text += pick(ALPHABET);
    if (chance(0.05)) text = `${pick(ALPHABET)}${text} ${soup(4)}`;
    set.add(text);
  }
  return [...set];
}

function save(name: string, inputs: unknown[][], run: (...args: never[]) => unknown): void {
  const lines = inputs.map((args) => {
    try {
      const result = run(...(args as never[]));
      return JSON.stringify({ a: args, r: result === undefined ? null : result });
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      return JSON.stringify({ a: args, e: error.message });
    }
  });
  const different = new Set(inputs.map((i) => JSON.stringify(i))).size;
  writeFileSync(`${out}${name}.jsonl.gz`, gzipSync(`${lines.join("\n")}\n`));
  console.log(`${name}: ${lines.length} cases, ${different} different, ${lines.filter((l) => l.includes('"e":')).length} errors`);
}
const one = (name: string, inputs: string[], run: (text: string) => unknown) => save(name, inputs.map((t) => [t]), run);

// ---------- the random numbers, which decide everything that is seeded ----------
const seeds = [...new Set(["", "0", "demo", "sakura", "fixtures", "名前", "髙橋", "\u{1f600}", "a".repeat(500), ...Array.from({ length: 1500 }, () => (chance(0.3) ? soup(20) : `seed-${int(1e9)}`))])];
save("create_random", [...seeds.map((s) => [s]), [7], [0], [-3], [2026]], (seed: string) => {
  const next = core.createRandom(seed);
  return Array.from({ length: 20 }, next);
});

// ---------- people ----------
const GENDERS = ["male", "female", "unisex", "any"] as const;
const ERAS = ["meiji", "taisho", "showa", "heisei", "reiwa"] as const;
const THEMES = core.getAvailableTags();
const DAYS = ["2026-12-07", "2026-12-25", "2019-05-01", "1989-01-07", "2000-02-29", "1912-07-30", "2031-01-01"];
function options(): Record<string, unknown> {
  const o: Record<string, unknown> = { seed: chance(0.1) ? int(1000) : chance(0.1) ? soup(10) : `s${int(1e7)}`, today: chance(0.9) ? "2026-12-07" : pick(DAYS) };
  if (chance(0.3)) o.gender = pick(GENDERS);
  const years = int(10);
  if (years === 0) o.era = pick(ERAS);
  else if (years === 1) o.decade = 1870 + 10 * int(16);
  else if (years === 2) {
    const from = 1900 + 5 * int(20);
    o.born = { from, to: from + pick([0, 1, 9, 30]) };
  }
  if (chance(0.15)) o.rarity = pick(["common", "mixed", "rare"]);
  if (chance(0.1)) o.region = pick(core.REGIONS);
  if (chance(0.05)) o.length = 1 + int(3);
  if (chance(0.06)) o.themes = [pick(THEMES)];
  if (chance(0.02)) o.themes = [pick(THEMES), pick(THEMES)];
  if (chance(0.05)) o.widen = false;
  if (chance(0.05)) o.avoidFamous = false;
  if (chance(0.03)) o.exclude = ["佐藤 誠", "鈴木一郎", "髙橋 博", "田中清"];
  if (chance(0.01)) o.datasetVersion = pick([core.DATASET_VERSION, "0000000000000000"]);
  return o;
}
const WRONG: Array<Record<string, unknown>> = [
  { era: "x" }, { region: "mars" }, { length: 9 }, { length: 0 }, { decade: 1955 }, { themes: ["nope"] }, { rarity: "x" }, { gender: "x" },
  { today: "2026-02-30" }, { today: "7 December" }, { born: { from: 2000, to: 1990 } }, { born: { from: 2100, to: 2110 } }, { decade: 2100 },
  { born: { from: 1800, to: 1850 }, widen: false }, { datasetVersion: "x" }, { length: 5, themes: ["sea"], region: "okinawa" },
  { born: { from: 5, to: 2000 } }, { born: { from: 1990, to: 100000 } },
].map((o) => ({ seed: "wrong", today: "2026-12-07", ...o }));
const asked = (n: number, make: () => Record<string, unknown> = options) => [...WRONG.map((o) => [o]), ...Array.from({ length: n }, () => [make()])];
const counted = () => ({ ...options(), count: int(7), ...(chance(0.2) ? { femaleShare: pick([0, 0.25, 0.5, 1]) } : {}), ...(chance(0.2) ? { unique: pick([true, false, "written"]) } : {}) });

save("person", asked(1500), (o: never) => core.person(o));
save("person_full", asked(1000), (o: never) => full.person(o));
save("people", [...asked(1000, counted), [{ seed: "fixtures", count: 500, today: "2026-12-07" }], [{ seed: "x", count: -1 }], [{ seed: "x", femaleShare: 2 }], [{ seed: "x", count: 400, born: { from: 1870, to: 1870 }, today: "2026-12-07" }]], (o: never) => core.people(o));
save("person_stream", asked(1000, () => ({ ...options() })), (o: { seed: unknown }) => {
  const next = core.personStream(o as never);
  return [next(), next({ gender: "female" }), next()];
});
save("family", [...asked(1000, () => ({ ...options(), ...(chance(0.3) ? { children: int(5) } : {}) })), [{ seed: "x", children: 13 }]], (o: never) => core.family(o));
save("surname", asked(1100), (o: never) => core.surname(o));
save("given_name", asked(1100), (o: never) => core.givenName(o));
save("surnames", asked(1000, () => ({ ...options(), count: int(8) })), (o: never) => core.surnames(o));
save("given_names", asked(1000, () => ({ ...options(), count: int(8) })), (o: never) => core.givenNames(o));

// ---------- lookups ----------
const roman = () => pick([reading(), core.toRomaji(reading()), core.toRomaji(reading(), "ascii"), core.toRomaji(reading(), "passport")]);
one("ways_to_write", texts(1100, roman), (t) => core.waysToWrite(t));
save("ways_to_write_full", texts(1000, roman).map((t) => [t, { kind: pick(["family", "given"]) }]), (t: string, o: never) => full.waysToWrite(t, o));
one("readings_of", texts(1100, written), (t) => core.readingsOf(t));
one("readings_of_full", texts(1000, written), (t) => full.readingsOf(t));
const MEANINGS = ["moon", "sea", "love", "tree", "plum", "gold", "wise", "the", "field", "high mountain", "ab", "zzzz", "rice"];
save("search", texts(1050, () => pick([written(), reading().slice(0, 3), roman().slice(0, 5), pick(MEANINGS)])).map((t) => [t, { limit: int(6), ...(chance(0.2) ? { kind: pick(["family", "given"]) } : {}), ...(chance(0.2) ? { gender: pick(GENDERS) } : {}) }]), (t: string, o: never) => core.search(t, o));
const chars = [...new Set([...rows(surnamesCore, givenCore).flatMap((r) => [...r[0]!]), ...ALPHABET, "", "AB", "一丁", "葛\u{e0100}"])];
for (let code = 0x4e00; chars.length < 2600; code += 7) chars.push(String.fromCodePoint(code));
one("kanji_info", chars, (t) => core.kanjiInfo(t));
one("kanji_info_full", chars, (t) => full.kanjiInfo(t));
one("kanji_list", chars, (t) => core.kanjiList(t));

// ---------- splitting and checking ----------
const fullNames = () => {
  const family = pick(families);
  const given = pick(givens);
  const gap = pick(["", "", "", " ", "　", "  "]);
  const kana = pick([undefined, undefined, family.kana + given.kana, `${family.kana} ${given.kana}`, core.toKatakana(family.kana + given.kana), reading(), "あ", "abc", ""]);
  return [`${family.kanji}${gap}${given.kanji}`, ...(kana === undefined ? [] : [kana])];
};
const splits = [...texts(300, written).map((t) => [t]), ...Array.from({ length: 1500 }, fullNames), ["黑田太郎", "くろだたろう"], ["竜弥真矢", "りゅうやしんや"], ["齋藤 一", "さいとうはじめ"], ["山".repeat(80), "やま".repeat(80)], ["一".repeat(70)]];
save("split_name", splits, (n: string, r?: string) => core.splitName(n, r));
save("split_name_candidates", splits, (n: string, r?: string) => core.splitNameCandidates(n, r));
const checks = [
  ...Array.from({ length: 1300 }, () => {
    const family = pick(families);
    const given = pick(givens);
    return pick([[family.kanji, family.kana], [given.kanji, given.kana], [given.kanji, reading()], [family.kanji, core.toKatakana(family.kana)], [family.kanji + given.kanji, family.kana + given.kana]]);
  }),
  ...texts(400, written).map((t) => [t, reading()]),
];
save("check_reading", checks, (w: string, f: string) => core.checkReading(w, f));
one("check_given_name", texts(1100, written), (t) => core.checkGivenName(t));
one("to_standard_forms", texts(1100, written), (t) => core.toStandardForms(t));
save("same_name", texts(1100, written).map((t) => [t, pick([t, core.toStandardForms(t), ` ${t.normalize("NFD")}`, written()])]), (a: string, b: string) => core.sameName(a, b));

// ---------- kana and romaji ----------
const every: string[] = [];
for (const [first, last] of [[0x20, 0x7e], [0x3000, 0x30ff], [0xff00, 0xff9f]]) for (let c = first!; c <= last!; c++) every.push(String.fromCodePoint(c));
const kanaInputs = [...new Set([...every, ...texts(1500)])];
one("to_hiragana", kanaInputs, core.toHiragana);
one("to_katakana", kanaInputs, core.toKatakana);
one("to_half_width_katakana", kanaInputs, core.toHalfWidthKatakana);
one("normalize_width", kanaInputs, core.normalizeWidth);
one("normalize_kana", kanaInputs, core.normalizeKana);
one("is_hiragana", kanaInputs, core.isHiragana);
one("is_katakana", kanaInputs, core.isKatakana);
one("is_kana", kanaInputs, core.isKana);
one("is_kanji_char", chars, core.isKanjiChar);
const { expandRepeats } = await import("../../src/kana.ts");
one("expand_repeats", kanaInputs, expandRepeats);
one("gojuon_key", kanaInputs, core.gojuonKey);
save("compare_readings", kanaInputs.map((t) => [t, pick(kanaInputs)]), core.compareReadings);
save("sort_by_reading", Array.from({ length: 1000 }, () => [Array.from({ length: 2 + int(8) }, () => (chance(0.3) ? soup(5) : reading()))]), (list: string[]) => core.sortByReading(list, (x) => x));
const STYLES = ["hepburn", "ascii", "passport", "modified-hepburn", "hepburn-passport", "kunrei", "nihon-shiki", "keyboard"] as const;
save("to_romaji", [...kanaInputs.flatMap((t) => STYLES.map((s) => [t, s])), ...families.slice(0, 500).map((f) => [[f.kana.slice(0, 2), f.kana.slice(2)], pick(STYLES)])], core.toRomaji);
const romaji = [...new Set([...texts(600, roman), ...Array.from({ length: 1200 }, () => Array.from({ length: int(8) }, () => pick([..."aiueokstnhmyrwgzdbpjfvc'-", "ā", "ō", "sh", "ch", "tsu", "kya", " "])).join(""))])];
one("from_romaji", romaji, core.fromRomaji);
one("romaji_key", romaji, core.romajiKey);
one("capitalize", romaji, core.capitalize);

// ---------- writing names out ----------
const somePeople = Array.from({ length: 1000 }, (_, i) => ({ seed: `w${i}`, today: "2026-12-07" }));
const SCRIPTS = ["kanji", "hiragana", "katakana", "halfWidthKatakana", "romaji", "ascii", "passport"] as const;
save("format_name", somePeople.map((o) => [o, { script: pick(SCRIPTS), ...(chance(0.6) ? { honorific: pick(["san", "sama", "kun", "chan", "sensei", "senpai", "dono"]) } : {}), ...(chance(0.3) ? { order: pick(["japanese", "western", "other", ""]) } : {}), ...(chance(0.2) ? { part: pick(["full", "family", "given"]) } : {}), ...(chance(0.1) ? { separator: pick(["", "　", "・"]) } : {}) }]), (o: never, f: never) => core.formatName(core.person(o), f));
save("ruby", somePeople.map((o) => [o, { kana: pick(["hiragana", "katakana"]), ...(chance(0.1) ? { separator: "<&\">" } : {}) }]), (o: never, f: never) => core.ruby(core.person(o), f));
const lists = Array.from({ length: 1000 }, (_, i) => [{ seed: `t${i}`, count: int(4), today: "2026-12-07" }]);
save("to_csv", lists, (o: never) => core.toCSV(core.people(o)));
save("to_sql", lists, (o: never) => core.toSQL(core.people(o)));
save("to_json", lists, (o: never) => core.toJSON(core.people(o)));

// ---------- kinds of name ----------
const named = Array.from({ length: 1200 }, () => (chance(0.5) ? ["family", pick(families)] : ["given", pick(givens)]) as [string, { kanji: string; kana: string }]);
save("tags_of_name", named.map(([kind, e]) => [{ kind, kanji: e.kanji, hiragana: core.normalizeKana(e.kana) }]), tags.tagsOfName);
const words = tags.NANORI_TAGS.flatMap((t) => [t.id, t.name.en, t.name.ja, t.reading, ...t.words.en, ...t.words.ja]);
const phrases = [...new Set([...words, ...Array.from({ length: 1200 }, () => Array.from({ length: 1 + int(3) }, () => pick([...words, "name", "names", "with", "の", "名前", "山", "haru", "翔", "xyz"])).join(pick([" ", "の", "　", ""])))])];
one("name_tags_matching", phrases, tags.nameTagsMatching);
save("find_names", phrases.slice(0, 1100).map((p) => [p, { limit: int(5), ...(chance(0.15) ? { kind: pick(["family", "given"]) } : {}) }]), (q: string, o: never) => tags.findNames(q, o));

// ---------- JMnedict ----------
one("dictionary_ways_to_write", texts(1050, roman), dictionary.dictionaryWaysToWrite);
one("dictionary_readings", texts(1100, written), dictionary.dictionaryReadings);
save("is_dictionary_name", texts(1100, written).map((t) => (chance(0.5) ? [t] : [t, reading()])), dictionary.isDictionaryName);

// ---------- what has no input ----------
for (const [suffix, api] of [["", core], ["_full", full]] as const) save(`whole${suffix}`, [["stats"], ["edgeCases"]], (name: "stats" | "edgeCases") => api[name]());
save("form_fixtures", [[]], fixtures.formFixtures);
save("dictionary_stats", [[]], dictionary.dictionaryStats);
