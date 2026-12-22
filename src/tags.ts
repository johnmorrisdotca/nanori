/**
 * Kind tags for every name in the full set: family or given, how common it is, how it is written, where a surname is from and when a
 * given name was used. Each tag is worked out from what the sources record about that name with that reading; nothing is added to the data.
 */
import famousCore from "./data/famous-core.ts";
import famousMore from "./data/famous-more.ts";
import givenCore from "./data/given-core.ts";
import givenMore from "./data/given-more.ts";
import kanjiAll from "./data/kanji-all.ts";
import { DECADE_PEOPLE, VARIANTS } from "./data/lists.ts";
import surnamesCore from "./data/surnames-core.ts";
import surnamesMore from "./data/surnames-more.ts";
import { isKana, isKanjiChar, isKatakana, normalizeWidth } from "./kana.ts";
import { createNanori, REGIONS, type Entry } from "./nanori.ts";
import type { GenderOption, GivenName, NamePart } from "./types.ts";

const full = createNanori(() => ({ surnames: [surnamesCore, surnamesMore], given: [givenCore, givenMore], kanji: [kanjiAll], famous: [famousCore, famousMore] }));

/**
 * The id of one tag.
 *
 * @example
 * ```ts
 * import type { NameTagId } from "@johnmorrisdotca/nanori/tags";
 *
 * const tag: NameTagId = "heisei";
 * console.log(tag);
 * ```
 */
export type NameTagId =
  "family-name" | "given-name" | "male-name" | "female-name" | "unisex-name" | "common" | "rare" | "one-kanji" | "multiple-kanji" | "hiragana" | "katakana" | "jinmeiyo-kanji" | "uncommon-kanji" | "variant-form" | "regional" | "hokkaido" | "tohoku" | "kanto" | "chubu" | "kansai" | "chugoku" | "shikoku" | "kyushu" | "okinawa" | "meiji" | "taisho" | "showa" | "heisei" | "reiwa" | "historical" | "modern" | "sea" | "water" | "sky" | "seasons" | "flowers" | "plants" | "light" | "colours" | "virtue" | "wisdom" | "strength" | "peace" | "beauty" | "joy" | "animals" | "land" | "treasure" | "arts" | "numbers" | "birth-order";

/**
 * One tag: its id, its name and reading, and the words a search may use for it.
 *
 * @example
 * ```ts
 * import { NANORI_TAGS, type NameTag } from "@johnmorrisdotca/nanori/tags";
 *
 * const first: NameTag = NANORI_TAGS[0]!;
 * console.log(first.name.en, first.words.ja);
 * ```
 */
export interface NameTag {
  id: NameTagId;
  name: { en: string; ja: string };
  /** The Japanese name in hiragana. */
  reading: string;
  words: { en: string[]; ja: string[] };
}

/**
 * Every tag, in English and Japanese.
 *
 * @example
 * ```ts
 * import { NANORI_TAGS } from "@johnmorrisdotca/nanori/tags";
 *
 * console.log(NANORI_TAGS.find((tag) => tag.id === "heisei")!.name.ja);
 * ```
 */
export const NANORI_TAGS: readonly NameTag[] = [
  { id: "family-name", name: { en: "Family name", ja: "名字" }, reading: "みょうじ", words: { en: ["family name", "family names", "surname", "surnames", "last name", "last names"], ja: ["苗字", "姓"] } },
  { id: "given-name", name: { en: "Given name", ja: "下の名前" }, reading: "したのなまえ", words: { en: ["given name", "given names", "first name", "first names"], ja: ["ファーストネーム"] } },
  { id: "male-name", name: { en: "Boys' name", ja: "男性の名前" }, reading: "だんせいのなまえ", words: { en: ["male", "boy", "boys", "boys'"], ja: ["男の名前", "男の子の名前", "おとこのこのなまえ", "男性", "だんせい"] } },
  { id: "female-name", name: { en: "Girls' name", ja: "女性の名前" }, reading: "じょせいのなまえ", words: { en: ["female", "girl", "girls", "girls'"], ja: ["女の名前", "女の子の名前", "おんなのこのなまえ", "女性", "じょせい"] } },
  { id: "unisex-name", name: { en: "Unisex name", ja: "男女どちらにも使う名前" }, reading: "だんじょどちらにもつかうなまえ", words: { en: ["unisex", "gender-neutral"], ja: ["中性的な名前", "ちゅうせいてきななまえ", "男女兼用", "だんじょけんよう"] } },
  { id: "common", name: { en: "Common", ja: "よくある名前" }, reading: "よくあるなまえ", words: { en: ["common", "popular"], ja: ["多い名前", "おおいなまえ", "人気の名前", "にんきのなまえ"] } },
  { id: "rare", name: { en: "Rare", ja: "珍しい名前" }, reading: "めずらしいなまえ", words: { en: ["rare", "unusual"], ja: ["珍しい", "めずらしい", "レアな名前"] } },
  { id: "one-kanji", name: { en: "One kanji", ja: "漢字一文字の名前" }, reading: "かんじひともじのなまえ", words: { en: ["one kanji", "single kanji", "one-kanji"], ja: ["一文字", "ひともじ", "一字", "いちじ"] } },
  { id: "multiple-kanji", name: { en: "Two or more kanji", ja: "漢字二文字以上の名前" }, reading: "かんじふたもじいじょうのなまえ", words: { en: ["multiple kanji", "two or more kanji", "multiple-kanji"], ja: ["二文字以上", "ふたもじいじょう", "複数の漢字", "ふくすうのかんじ"] } },
  { id: "hiragana", name: { en: "In hiragana", ja: "ひらがなの名前" }, reading: "ひらがなのなまえ", words: { en: ["hiragana"], ja: ["ひらがな", "平仮名"] } },
  { id: "katakana", name: { en: "In katakana", ja: "カタカナの名前" }, reading: "かたかなのなまえ", words: { en: ["katakana"], ja: ["カタカナ", "片仮名", "かたかな"] } },
  { id: "jinmeiyo-kanji", name: { en: "Name-use kanji", ja: "人名用漢字を使う名前" }, reading: "じんめいようかんじをつかうなまえ", words: { en: ["name-use kanji", "name kanji", "jinmeiyo"], ja: ["人名用漢字", "じんめいようかんじ"] } },
  { id: "uncommon-kanji", name: { en: "Uncommon kanji", ja: "常用漢字でない漢字を使う名前" }, reading: "じょうようかんじでないかんじをつかうなまえ", words: { en: ["uncommon kanji", "non-joyo kanji", "unusual kanji", "rare kanji"], ja: ["常用外の漢字", "じょうようがいのかんじ", "珍しい漢字", "めずらしいかんじ", "難しい漢字", "むずかしいかんじ"] } },
  { id: "variant-form", name: { en: "Old or variant character form", ja: "旧字体や異体字の名前" }, reading: "きゅうじたいやいたいじのなまえ", words: { en: ["variant form", "old form", "variant kanji", "old kanji"], ja: ["旧字体", "きゅうじたい", "旧字", "きゅうじ", "異体字", "いたいじ"] } },
  { id: "regional", name: { en: "Regional surname", ja: "地域に多い名字" }, reading: "ちいきにおおいみょうじ", words: { en: ["regional"], ja: ["地方の名字", "ちほうのみょうじ", "ご当地の名字"] } },
  { id: "hokkaido", name: { en: "Hokkaido surname", ja: "北海道に多い名字" }, reading: "ほっかいどうにおおいみょうじ", words: { en: ["hokkaido"], ja: ["北海道", "ほっかいどう"] } },
  { id: "tohoku", name: { en: "Tohoku surname", ja: "東北に多い名字" }, reading: "とうほくにおおいみょうじ", words: { en: ["tohoku"], ja: ["東北", "とうほく"] } },
  { id: "kanto", name: { en: "Kanto surname", ja: "関東に多い名字" }, reading: "かんとうにおおいみょうじ", words: { en: ["kanto"], ja: ["関東", "かんとう"] } },
  { id: "chubu", name: { en: "Chubu surname", ja: "中部に多い名字" }, reading: "ちゅうぶにおおいみょうじ", words: { en: ["chubu"], ja: ["中部", "ちゅうぶ"] } },
  { id: "kansai", name: { en: "Kansai surname", ja: "関西に多い名字" }, reading: "かんさいにおおいみょうじ", words: { en: ["kansai", "kinki"], ja: ["関西", "かんさい", "近畿", "きんき"] } },
  { id: "chugoku", name: { en: "Chugoku surname", ja: "中国地方に多い名字" }, reading: "ちゅうごくちほうにおおいみょうじ", words: { en: ["chugoku"], ja: ["中国地方", "ちゅうごくちほう"] } },
  { id: "shikoku", name: { en: "Shikoku surname", ja: "四国に多い名字" }, reading: "しこくにおおいみょうじ", words: { en: ["shikoku"], ja: ["四国", "しこく"] } },
  { id: "kyushu", name: { en: "Kyushu surname", ja: "九州に多い名字" }, reading: "きゅうしゅうにおおいみょうじ", words: { en: ["kyushu"], ja: ["九州", "きゅうしゅう"] } },
  { id: "okinawa", name: { en: "Okinawa surname", ja: "沖縄に多い名字" }, reading: "おきなわにおおいみょうじ", words: { en: ["okinawa", "okinawan"], ja: ["沖縄", "おきなわ"] } },
  { id: "meiji", name: { en: "Meiji era name", ja: "明治の名前" }, reading: "めいじのなまえ", words: { en: ["meiji", "meiji era"], ja: ["明治", "めいじ", "明治時代", "めいじじだい"] } },
  { id: "taisho", name: { en: "Taisho era name", ja: "大正の名前" }, reading: "たいしょうのなまえ", words: { en: ["taisho", "taisho era"], ja: ["大正", "たいしょう", "大正時代", "たいしょうじだい"] } },
  { id: "showa", name: { en: "Showa era name", ja: "昭和の名前" }, reading: "しょうわのなまえ", words: { en: ["showa", "showa era"], ja: ["昭和", "しょうわ", "昭和時代", "しょうわじだい"] } },
  { id: "heisei", name: { en: "Heisei era name", ja: "平成の名前" }, reading: "へいせいのなまえ", words: { en: ["heisei", "heisei era"], ja: ["平成", "へいせい", "平成時代", "へいせいじだい"] } },
  { id: "reiwa", name: { en: "Reiwa era name", ja: "令和の名前" }, reading: "れいわのなまえ", words: { en: ["reiwa", "reiwa era"], ja: ["令和", "れいわ", "令和時代", "れいわじだい"] } },
  { id: "historical", name: { en: "Historical", ja: "昔の名前" }, reading: "むかしのなまえ", words: { en: ["historical", "old-fashioned", "traditional"], ja: ["昔風の名前", "むかしふうのなまえ", "古風な名前", "こふうななまえ"] } },
  { id: "modern", name: { en: "Modern", ja: "現代の名前" }, reading: "げんだいのなまえ", words: { en: ["modern", "recent"], ja: ["今どきの名前", "いまどきのなまえ", "最近の名前", "さいきんのなまえ"] } },
  { id: "sea", name: { en: "Name about the sea", ja: "海にちなむ名前" }, reading: "うみにちなむなまえ", words: { en: ["sea", "ocean"], ja: ["海の名前", "うみのなまえ"] } },
  { id: "water", name: { en: "Name about water", ja: "水にちなむ名前" }, reading: "みずにちなむなまえ", words: { en: ["water"], ja: ["水の名前", "みずのなまえ"] } },
  { id: "sky", name: { en: "Name about the sky", ja: "空にちなむ名前" }, reading: "そらにちなむなまえ", words: { en: ["sky"], ja: ["空の名前", "そらのなまえ"] } },
  { id: "seasons", name: { en: "Name about the seasons", ja: "季節にちなむ名前" }, reading: "きせつにちなむなまえ", words: { en: ["season", "seasons"], ja: ["季節の名前", "きせつのなまえ"] } },
  { id: "flowers", name: { en: "Name about flowers", ja: "花にちなむ名前" }, reading: "はなにちなむなまえ", words: { en: ["flower", "flowers"], ja: ["花の名前", "はなのなまえ"] } },
  { id: "plants", name: { en: "Name about plants", ja: "植物にちなむ名前" }, reading: "しょくぶつにちなむなまえ", words: { en: ["plant", "plants", "tree", "trees"], ja: ["植物の名前", "しょくぶつのなまえ"] } },
  { id: "light", name: { en: "Name about light", ja: "光にちなむ名前" }, reading: "ひかりにちなむなまえ", words: { en: ["light"], ja: ["光の名前", "ひかりのなまえ"] } },
  { id: "colours", name: { en: "Name about colours", ja: "色にちなむ名前" }, reading: "いろにちなむなまえ", words: { en: ["colour", "colours", "color", "colors"], ja: ["色の名前", "いろのなまえ"] } },
  { id: "virtue", name: { en: "Name about virtue", ja: "徳にちなむ名前" }, reading: "とくにちなむなまえ", words: { en: ["virtue"], ja: ["徳の名前", "とくのなまえ"] } },
  { id: "wisdom", name: { en: "Name about wisdom", ja: "知恵にちなむ名前" }, reading: "ちえにちなむなまえ", words: { en: ["wisdom"], ja: ["知恵の名前", "ちえのなまえ"] } },
  { id: "strength", name: { en: "Name about strength", ja: "強さにちなむ名前" }, reading: "つよさにちなむなまえ", words: { en: ["strength", "strong"], ja: ["強さの名前", "つよさのなまえ"] } },
  { id: "peace", name: { en: "Name about peace", ja: "平和にちなむ名前" }, reading: "へいわにちなむなまえ", words: { en: ["peace"], ja: ["平和の名前", "へいわのなまえ"] } },
  { id: "beauty", name: { en: "Name about beauty", ja: "美しさにちなむ名前" }, reading: "うつくしさにちなむなまえ", words: { en: ["beauty", "beautiful"], ja: ["美しさの名前", "うつくしさのなまえ"] } },
  { id: "joy", name: { en: "Name about joy", ja: "喜びにちなむ名前" }, reading: "よろこびにちなむなまえ", words: { en: ["joy", "happiness"], ja: ["喜びの名前", "よろこびのなまえ"] } },
  { id: "animals", name: { en: "Name about animals", ja: "動物にちなむ名前" }, reading: "どうぶつにちなむなまえ", words: { en: ["animal", "animals"], ja: ["動物の名前", "どうぶつのなまえ"] } },
  { id: "land", name: { en: "Name about the land", ja: "自然の地形にちなむ名前" }, reading: "しぜんのちけいにちなむなまえ", words: { en: ["land", "landscape"], ja: ["自然の地形の名前", "しぜんのちけいのなまえ"] } },
  { id: "treasure", name: { en: "Name about treasure", ja: "宝にちなむ名前" }, reading: "たからにちなむなまえ", words: { en: ["treasure", "jewel"], ja: ["宝の名前", "たからのなまえ"] } },
  { id: "arts", name: { en: "Name about the arts", ja: "芸術にちなむ名前" }, reading: "げいじゅつにちなむなまえ", words: { en: ["art", "arts"], ja: ["芸術の名前", "げいじゅつのなまえ"] } },
  { id: "numbers", name: { en: "Name about numbers", ja: "数字にちなむ名前" }, reading: "すうじにちなむなまえ", words: { en: ["number", "numbers"], ja: ["数字の名前", "すうじのなまえ"] } },
  { id: "birth-order", name: { en: "Name about birth order", ja: "生まれた順にちなむ名前" }, reading: "うまれたじゅんにちなむなまえ", words: { en: ["birth order"], ja: ["生まれた順の名前", "うまれたじゅんのなまえ"] } },
];

// the decades (from 1860) each era mostly covers
const ERA_DECADES = [["meiji", 0, 4], ["taisho", 5, 6], ["showa", 7, 12], ["heisei", 13, 15]] as const;
const OLD_FORMS = new Set([...VARIANTS].filter((_, i) => i % 2 === 0));
// the share of all bearers in the full set that each region holds: a surname is "from" a region only well above it
let national: number[] | null = null;

function tagEntry(e: Entry): NameTagId[] {
  const { surnames, eraFit, genderOf } = full.records();
  const chars = [...e.kanji];
  const kanji = chars.filter(isKanjiChar);
  const tags: NameTagId[] = [e.kind === "family" ? "family-name" : "given-name"];
  if (e.count >= 25) tags.push("common");
  if (e.count <= 2) tags.push("rare");
  if (kanji.length === 1 && chars.length === 1) tags.push("one-kanji");
  if (kanji.length > 1) tags.push("multiple-kanji");
  if (isKatakana(e.kanji)) tags.push("katakana");
  else if (isKana(e.kanji)) tags.push("hiragana");
  const lists = kanji.map(full.kanjiList);
  if (lists.includes("jinmeiyo")) tags.push("jinmeiyo-kanji");
  if (lists.some((list) => list !== "joyo")) tags.push("uncommon-kanji");
  if (chars.some((ch) => OLD_FORMS.has(ch))) tags.push("variant-form");
  if (e.kind === "family") {
    if (!national) {
      const totals = REGIONS.map((_, i) => surnames.reduce((n, s) => n + s.regions[i]!, 0));
      const all = totals.reduce((a, b) => a + b, 0);
      national = totals.map((n) => n / all);
    }
    const placed = e.regions.reduce((a, b) => a + b, 0);
    const from = REGIONS.filter((_, i) => e.regions[i]! >= 3 && e.regions[i]! / placed >= Math.max(0.5, 2 * national![i]!));
    if (from.length) tags.push("regional", ...from);
  } else {
    const gender = genderOf(e);
    tags.push(gender === "male" ? "male-name" : gender === "female" ? "female-name" : "unisex-name");
    const rate = eraFit(e).map((n, d) => n / Math.max(2000, DECADE_PEOPLE[d] ?? 0));
    const total = rate.reduce((a, b) => a + b, 0);
    const share = (from: number, to: number) => (total ? rate.slice(from, to + 1).reduce((a, b) => a + b, 0) / total : 0);
    for (const [era, from, to] of ERA_DECADES) if (share(from, to) >= 0.4) tags.push(era);
    // too few people born since 2020 are recorded to weigh: one bearer born then is the evidence
    if (e.decades[16]) tags.push("reiwa");
    if (share(0, 6) >= 0.5) tags.push("historical");
    if (share(13, 16) >= 0.5) tags.push("modern");
  }
  for (const theme of full.part(e).themes) tags.push(theme);
  return tags;
}

let index: Map<string, { entry: Entry; tags: NameTagId[] }> | null = null;
function tagged() {
  if (index) return index;
  const { surnames, given } = full.records();
  index = new Map([...surnames, ...given].map((entry) => [`${entry.kind}|${entry.kanji}|${entry.kana}`, { entry, tags: tagEntry(entry) }]));
  return index;
}

/**
 * The tags of one name: this kind, written this way, with this reading. The same kanji read another way can carry other tags.
 *
 * @param name A name from any of the package's functions.
 * @returns The tag ids, or an empty list for a name the full set does not hold.
 * @example
 * ```ts
 * import { search } from "@johnmorrisdotca/nanori";
 * import { tagsOfName } from "@johnmorrisdotca/nanori/tags";
 *
 * console.log(tagsOfName(search("金城", { kind: "family" })[0]!));
 * ```
 */
export function tagsOfName(name: Pick<NamePart, "kind" | "kanji" | "hiragana">): NameTagId[] {
  return [...(tagged().get(`${name.kind}|${name.kanji}|${name.hiragana}`)?.tags ?? [])];
}

// longest first, so that "uncommon kanji" is read before "common"
const WORDS = NANORI_TAGS.flatMap((tag) => [tag.id, tag.name.en, tag.name.ja, tag.reading, ...tag.words.en, ...tag.words.ja].map((word) => [word.toLowerCase(), tag.id] as const)).sort((a, b) => b[0].length - a[0].length);
const FILLER = new Set(["name", "names", "with", "a", "an", "the", "of", "from", "in", "for", "born", "kanji", "の", "名前", "なまえ"]);

function read(query: string): { tags: NameTagId[]; rest: string } {
  let phrase = normalizeWidth(query).toLowerCase();
  const tags = new Set<NameTagId>();
  for (const [word, id] of WORDS) {
    const latin = /^[\x20-\x7e]+$/.test(word);
    const next = phrase.replace(new RegExp(latin ? `(?<![a-z])${word}(?![a-z])` : `${word}の?`, "g"), " ");
    if (next === phrase) continue;
    tags.add(id);
    phrase = next;
  }
  return { tags: [...tags], rest: phrase.split(/\s+/).filter((word) => word && !FILLER.has(word)).join(" ") };
}

/**
 * The tags a phrase names, in English or Japanese.
 *
 * @param query Words such as "Okinawan surnames" or "平成の名前".
 * @returns The tag ids the phrase names.
 * @example
 * ```ts
 * import { nameTagsMatching } from "@johnmorrisdotca/nanori/tags";
 *
 * console.log(nameTagsMatching("Okinawan surnames"));
 * ```
 */
export function nameTagsMatching(query: string): NameTagId[] {
  return read(query).tags;
}

/**
 * Names by kind and by text, most common first. Every tag the phrase names must hold; other words in it are searched as `search` does.
 *
 * @param query Tag words, a name, or both.
 * @param options `kind` and `gender` narrow the names, `tags` adds tags that must all hold, `limit` is 100 by default.
 * @returns The names found, from the full set.
 * @example
 * ```ts
 * import { findNames } from "@johnmorrisdotca/nanori/tags";
 *
 * console.log(findNames("names with uncommon kanji", { limit: 5 }).map((name) => name.kanji));
 * ```
 */
export function findNames(query: string, options: { kind?: "family" | "given"; gender?: GenderOption; tags?: NameTagId[]; limit?: number } = {}): Array<NamePart | GivenName> {
  const { tags: named, rest } = read(query);
  const wanted = [...named, ...(options.tags ?? [])];
  const limit = options.limit ?? 100;
  if (!wanted.length) return full.search(query, options);
  const holds = (tags: NameTagId[]) => wanted.every((tag) => tags.includes(tag));
  if (rest) return full.search(rest, { ...options, limit: Infinity }).filter((name) => holds(tagsOfName(name))).slice(0, limit);
  const { genderOf } = full.records();
  return [...tagged().values()]
    .filter(({ entry, tags }) => holds(tags) && (!options.kind || entry.kind === options.kind) && (!options.gender || options.gender === "any" || entry.kind === "family" || genderOf(entry) === options.gender))
    .sort((a, b) => b.entry.count - a.entry.count)
    .slice(0, limit)
    .map(({ entry }) => full.part(entry));
}
