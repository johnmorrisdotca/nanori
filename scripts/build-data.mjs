// Turns the raw sources (scripts/fetch-sources.mjs) into the package's data in src/data/ and the counts in data/stats.json.
//   node scripts/build-data.mjs            (NANORI_SOURCES names the folder of raw files)
// Every name comes from a real person's name in Wikidata (CC0) or an entry of JMnedict (CC BY-SA 4.0, the opt-in entry only).
// Nothing is made by joining kanji: a family name or given name is kept only when real people carry it.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { execFileSync } from "node:child_process";
import process from "node:process";

const day = process.env.NANORI_DAY ?? "2026-12-06";
const SRC = process.env.NANORI_SOURCES ?? join(homedir(), "Projects", "backups", "nanori", `${day}-sources`);
const OUT = "src/data";
mkdirSync(OUT, { recursive: true });
mkdirSync("data", { recursive: true });

const FIRST_DECADE = 1860;
const DECADES = 17; // 1860s to 2020s
const CORE_SURNAMES = Number(process.env.NANORI_CORE_SURNAMES ?? 2000);
const CORE_GIVEN = Number(process.env.NANORI_CORE_GIVEN ?? 3000);
const MIN_PEOPLE = 2; // a name carried by one notable person alone may be a pen name; two independent people make it a name

// ---------- kana ----------
const toHira = (s) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
const isHira = (s) => /^[ぁ-ゖー]+$/.test(s);
const KANJI = /[々一-鿿㐀-䶿豈-﫿\u{20000}-\u{3134f}]/u;
const NAME_CHAR = /^[々一-鿿㐀-䶿豈-﫿\u{20000}-\u{3134f}ぁ-ゖァ-ヺヶー]+$/u;
const VOICE = { か: "が", き: "ぎ", く: "ぐ", け: "げ", こ: "ご", さ: "ざ", し: "じ", す: "ず", せ: "ぜ", そ: "ぞ", た: "だ", ち: "ぢ", つ: "づ", て: "で", と: "ど", は: "ば", ひ: "び", ふ: "ぶ", へ: "べ", ほ: "ぼ" };
const HALF = { は: "ぱ", ひ: "ぴ", ふ: "ぷ", へ: "ぺ", ほ: "ぽ" };

// ---------- Unihan ----------
function unihan() {
  const dir = join(process.env.TMPDIR ?? "/tmp", "nanori-unihan");
  mkdirSync(dir, { recursive: true });
  execFileSync("unzip", ["-o", "-q", join(SRC, "Unihan.zip"), "-d", dir]);
  const info = new Map();
  const get = (ch) => info.get(ch) ?? (info.set(ch, {}), info.get(ch));
  for (const file of ["Unihan_Readings.txt", "Unihan_OtherMappings.txt", "Unihan_IRGSources.txt", "Unihan_Variants.txt"]) {
    for (const line of readFileSync(join(dir, file), "utf8").split("\n")) {
      const m = /^U\+([0-9A-F]+)\t(kDefinition|kJapanese|kJoyoKanji|kJinmeiyoKanji|kTotalStrokes|kSemanticVariant|kZVariant|kJapaneseNewVariant|kJapaneseOldVariant)\t(.*)$/.exec(line);
      if (!m) continue;
      const ch = String.fromCodePoint(parseInt(m[1], 16));
      const value = m[3];
      const one = get(ch);
      if (m[2] === "kDefinition") one.meaning = value;
      else if (m[2] === "kJapanese") one.readings = value.split(" ").map(toHira);
      else if (m[2] === "kJoyoKanji") one.joyo = true;
      else if (m[2] === "kJinmeiyoKanji") one.jinmeiyo = true;
      else if (m[2] === "kTotalStrokes") one.strokes = Number(value.split(" ")[0]);
      else (one.variants ??= []).push(...value.split(" ").map((v) => String.fromCodePoint(parseInt(v.slice(2).split("<")[0], 16))));
    }
  }
  return info;
}
const KANJI_INFO = unihan();

// ---------- people ----------
const strip = (cell) => (cell ?? "").replace(/\^\^.*$/, "").replace(/@[a-z-]+$/, "").replace(/^"(.*)"$/, "$1");
const qid = (cell) => (cell ?? "").replace(/.*\/(Q\d+)>?$/, "$1");
const prefOf = new Map();
const prefIso = new Map();
if (existsSync(join(SRC, "wikidata-prefectures.tsv"))) {
  for (const line of readFileSync(join(SRC, "wikidata-prefectures.tsv"), "utf8").split("\n").slice(1)) {
    const [pref, iso] = line.split("\t");
    if (pref) prefIso.set(qid(pref), strip(iso));
  }
  for (const line of readFileSync(join(SRC, "wikidata-birthplace-prefecture.tsv"), "utf8").split("\n").slice(1)) {
    const [pob, pref] = line.split("\t");
    if (pob && prefIso.has(qid(pref))) prefOf.set(qid(pob), prefIso.get(qid(pref)));
  }
}
const REGION_OF_PREF = (iso) => {
  const n = Number(iso.slice(3));
  if (n === 1) return 0; // Hokkaidō
  if (n <= 7) return 1; // Tōhoku
  if (n <= 14) return 2; // Kantō
  if (n <= 23) return 3; // Chūbu
  if (n <= 30) return 4; // Kansai
  if (n <= 35) return 5; // Chūgoku
  if (n <= 39) return 6; // Shikoku
  if (n <= 46) return 7; // Kyūshū
  return 8; // Okinawa
};

const stageNames = new Set(existsSync(join(SRC, "wikidata-stage-names.tsv")) ? readFileSync(join(SRC, "wikidata-stage-names.tsv"), "utf8").split("\n").slice(1).map(qid).filter(Boolean) : []);
const people = new Map();
const files = readdirSync(SRC).filter((f) => /^wikidata-people-\d+-\d+\.tsv$/.test(f)).sort();
for (const file of files) {
  for (const line of readFileSync(join(SRC, file), "utf8").split("\n").slice(1)) {
    const cells = line.split("\t");
    if (cells.length < 5) continue;
    const id = qid(cells[0]);
    const year = Number(strip(cells[4]).slice(0, 4));
    if (!Number.isInteger(year) || year < 1868 || year > 2026 || stageNames.has(id)) continue;
    const prev = people.get(id);
    const row = prev ?? { id, label: strip(cells[1]).replace(/\s*[（(].*[)）]\s*$/, "").trim(), kana: strip(cells[2]).trim(), sex: null, year, pref: null, fam: null };
    const sex = qid(cells[3]);
    if (sex === "Q6581097") row.sex ??= "m";
    if (sex === "Q6581072") row.sex ??= "f";
    if (cells[5]) row.pref ??= prefOf.get(qid(cells[5])) ?? null;
    const famLabel = strip(cells[7]);
    const famKana = strip(cells[6]);
    if (famLabel && famKana && !row.fam) row.fam = { kanji: famLabel, kana: toHira(famKana) };
    people.set(id, row);
  }
}

// ---------- split each person into family and given ----------
const famDict = new Map();
const givDict = new Map();
const bump = (dict, kanji, kana, n = 1) => {
  const key = `${kanji}\t${kana}`;
  dict.set(key, (dict.get(key) ?? 0) + n);
};
const split = [];
const pending = [];
for (const p of people.values()) {
  const parts = toHira(p.kana).split(/[\s\u3000・=＝]+/).filter(Boolean);
  if (parts.length !== 2 || !parts.every(isHira)) continue;
  const label = p.label.replace(/[・=＝]/g, " ");
  if (!/^[^\s]+(\s[^\s]+)?$/.test(label)) continue;
  const one = { ...p, famKana: parts[0], givKana: parts[1] };
  const spaced = label.split(" ");
  if (spaced.length === 2) {
    one.famKanji = spaced[0];
    one.givKanji = spaced[1];
  } else if (p.fam && p.fam.kana === parts[0] && label.startsWith(p.fam.kanji) && label.length > p.fam.kanji.length) {
    one.famKanji = p.fam.kanji;
    one.givKanji = label.slice(p.fam.kanji.length);
  } else {
    one.label = label;
    pending.push(one);
    continue;
  }
  split.push(one);
}
for (const s of split) {
  bump(famDict, s.famKanji, s.famKana);
  bump(givDict, s.givKanji, s.givKana);
}
// Three passes: a split is taken when the family part with its reading, or the given part with its reading, is already known from another person.
for (let pass = 0; pass < 3; pass++) {
  const still = [];
  for (const one of pending) {
    const chars = [...one.label];
    let best = null;
    for (let k = 1; k < chars.length; k++) {
      const fam = chars.slice(0, k).join("");
      const giv = chars.slice(k).join("");
      const score = (famDict.get(`${fam}\t${one.famKana}`) ?? 0) * 2 + (givDict.get(`${giv}\t${one.givKana}`) ?? 0);
      if (score > 0 && (!best || score > best.score)) best = { score, fam, giv, tie: false };
      else if (best && score === best.score && score > 0) best.tie = true;
    }
    if (best && !best.tie) {
      one.famKanji = best.fam;
      one.givKanji = best.giv;
      split.push(one);
      bump(famDict, one.famKanji, one.famKana);
      bump(givDict, one.givKanji, one.givKana);
    } else still.push(one);
  }
  pending.splice(0, pending.length, ...still);
}

// ---------- keep plausible names ----------
// rakugo and other stage houses (春風亭, 林家 はやしや) are not family names
const okSurname = (kanji, kana) => !/亭$/.test(kanji) && !(/家$/.test(kanji) && /や$/.test(kana)) && NAME_CHAR.test(kanji) && KANJI.test(kanji) && [...kanji].length <= 5 && kana.length >= 1 && kana.length <= 10;
const okGiven = (kanji, kana) => NAME_CHAR.test(kanji) && [...kanji].length <= 5 && kana.length >= 1 && kana.length <= 10 && (KANJI.test(kanji) || toHira(kanji) === kana);
const surnames = new Map();
const given = new Map();
const entry = (map, kanji, kana) => {
  const key = `${kanji}\t${kana}`;
  if (!map.has(key)) map.set(key, { kanji, kana, count: 0, m: 0, f: 0, decades: new Array(DECADES).fill(0), regions: new Array(9).fill(0) });
  return map.get(key);
};
let usedPeople = 0;
for (const s of split) {
  if (!okSurname(s.famKanji, s.famKana) || !okGiven(s.givKanji, s.givKana)) continue;
  // a given name in katakana after the war, or katakana mixed with kanji (マリ子), is nearly always a stage name
  if (/[ァ-ヺ]/.test(s.givKanji) && (s.year >= 1945 || KANJI.test(s.givKanji))) continue;
  usedPeople++;
  const fam = entry(surnames, s.famKanji, s.famKana);
  fam.count++;
  if (s.pref) fam.regions[REGION_OF_PREF(s.pref)]++;
  const giv = entry(given, s.givKanji, s.givKana);
  giv.count++;
  if (s.sex) giv[s.sex]++;
  giv.decades[Math.min(DECADES - 1, Math.floor((s.year - FIRST_DECADE) / 10))]++;
}
const keep = (map, test) => [...map.values()].filter(test).sort((a, b) => b.count - a.count || (a.kana < b.kana ? -1 : a.kana > b.kana ? 1 : a.kanji < b.kanji ? -1 : 1));
const SURNAMES = keep(surnames, (e) => e.count >= MIN_PEOPLE);
// A given name is kept when two people carry it and their sexes agree enough to say who carries it; kana-only names need three.
const GIVEN = keep(given, (e) => e.count >= (KANJI.test(e.kanji) ? MIN_PEOPLE : 3) && e.m + e.f > 0);

// ---------- reading of each kanji: Unihan's readings, then what real names teach ----------
const learned = new Map();
const learn = (ch, r, n) => {
  if (!learned.has(ch)) learned.set(ch, new Map());
  learned.get(ch).set(r, (learned.get(ch).get(r) ?? 0) + n);
};
function candidates(ch) {
  const out = new Map();
  const add = (r, score) => {
    if (r && (out.get(r) ?? -1) < score) out.set(r, score);
  };
  const base = KANJI_INFO.get(ch)?.readings ?? [];
  for (const r of base) {
    add(r, 1);
    if (VOICE[r[0]]) add(VOICE[r[0]] + r.slice(1), 0.6);
    if (HALF[r[0]]) add(HALF[r[0]] + r.slice(1), 0.4);
    if (r.length > 1 && "つくちき".includes(r[r.length - 1])) add(r.slice(0, -1) + "っ", 0.5);
    for (let k = 1; k < r.length; k++) add(r.slice(0, k), 0.1 * k);
  }
  for (const [r, n] of learned.get(ch) ?? []) add(r, 1 + Math.log(1 + n));
  return out;
}
const candCache = new Map();
const cands = (ch) => candCache.get(ch) ?? (candCache.set(ch, candidates(ch)), candCache.get(ch));
/** The best split of `kana` among the characters of `kanji`, or null. With `wild`, one kanji may take any 1 to 4 kana (it is then learnt). */
function align(kanji, kana, wild) {
  const chars = [...kanji];
  const n = chars.length;
  const memo = new Map();
  const go = (i, p, usedWild) => {
    if (i === n) return p === kana.length ? { score: 0, parts: [], wildAt: -1 } : null;
    const key = `${i},${p},${usedWild}`;
    if (memo.has(key)) return memo.get(key);
    let best = null;
    const ch = chars[i];
    const options = [];
    if (!KANJI.test(ch) || ch === "々") {
      if (ch === "々") {
        const prev = chars[i - 1];
        for (const [r, s] of prev ? cands(prev) : []) options.push([r, s]);
      } else options.push([toHira(ch), 2]);
    } else for (const [r, s] of cands(ch)) options.push([r, s]);
    for (const [r, s] of options) {
      if (!kana.startsWith(r, p)) continue;
      const rest = go(i + 1, p + r.length, usedWild);
      if (rest && (!best || rest.score + s > best.score)) best = { score: rest.score + s, parts: [r, ...rest.parts], wildAt: rest.wildAt };
    }
    if (wild && !usedWild && KANJI.test(ch) && ch !== "々") {
      for (let len = 1; len <= 4 && p + len <= kana.length; len++) {
        const rest = go(i + 1, p + len, true);
        const wildReading = kana.slice(p, p + len);
        // a guess that only lengthens a reading the kanji already has (渡 わた → わたな) is less likely than a new one
        const penalty = [...cands(ch).keys()].some((r) => r.length < len && wildReading.startsWith(r)) ? 2.5 : 1.5;
        if (rest && (!best || rest.score - penalty > best.score)) best = { score: rest.score - penalty, parts: [wildReading, ...rest.parts], wildAt: i };
      }
    }
    memo.set(key, best);
    return best;
  };
  return go(0, 0, false);
}
const ALL = [...SURNAMES, ...GIVEN];
for (let pass = 0; pass < 3; pass++) {
  candCache.clear();
  const found = new Map();
  for (const e of ALL) {
    if ([...e.kanji].length === 1 && KANJI.test(e.kanji)) {
      found.set(`${e.kanji}\t${e.kana}`, 3);
      continue;
    }
    const a = align(e.kanji, e.kana, true);
    if (a && a.wildAt >= 0) {
      const ch = [...e.kanji][a.wildAt];
      const key = `${ch}\t${a.parts[a.wildAt]}`;
      found.set(key, (found.get(key) ?? 0) + 1);
    }
  }
  learned.clear();
  for (const [key, n] of found) if (n >= 3) learn(...key.split("\t"), n);
}
candCache.clear();
const nameReadings = new Map();
for (const e of ALL) {
  const a = [...e.kanji].length === 1 ? { parts: [e.kana] } : align(e.kanji, e.kana, true);
  e.parts = a && KANJI.test(e.kanji) ? a.parts : null;
  if (a) [...e.kanji].forEach((ch, i) => {
    if (!KANJI.test(ch) || ch === "々") return;
    if (!nameReadings.has(ch)) nameReadings.set(ch, new Map());
    nameReadings.get(ch).set(a.parts[i], (nameReadings.get(ch).get(a.parts[i]) ?? 0) + e.count);
  });
}

// ---------- themes, from the kanji's English meanings ----------
const THEMES = {
  sea: /\b(sea|ocean|wave|waves|bay|shore|beach|tide|coast|harbor|inlet)\b/,
  water: /\b(water|river|stream|lake|pond|spring water|brook|flow|clear|pure)\b/,
  sky: /\b(sky|heaven|heavens|cloud|clouds|star|stars|moon|rain|snow|wind|rainbow|soar|fly)\b/,
  seasons: /\b(spring season|spring|summer|autumn|fall season|winter|season)\b/,
  flowers: /\b(flower|flowers|blossom|bloom|plum|cherry|lotus|orchid|chrysanthemum|rose|lily|peony|camellia|iris|wisteria)\b/,
  plants: /\b(tree|trees|forest|grove|woods|pine|bamboo|leaf|leaves|grass|rice|wheat|sprout|seedling|bud|cedar|willow|oak|vine|rattan|fruit)\b/,
  light: /\b(sun|light|bright|shine|shining|brilliant|dawn|morning|clear|radiant|glitter|sparkle|daybreak)\b/,
  colours: /\b(red|blue|green|white|black|purple|yellow|crimson|indigo|scarlet|vermilion|azure|color|colour|violet)\b/,
  virtue: /\b(virtue|virtuous|honest|sincere|sincerity|loyal|righteous|righteousness|benevolent|benevolence|courtesy|polite|filial|truth|true|faith|faithful|kind|good|upright|honor|honour|integrity)\b/,
  wisdom: /\b(wise|wisdom|intelligent|knowledge|learn|learning|clever|scholar|understand|knowing|enlightened)\b/,
  strength: /\b(strong|strength|brave|courage|courageous|firm|hero|heroic|power|powerful|vigorous|military|warrior|robust|valiant|bold)\b/,
  peace: /\b(peace|peaceful|harmony|harmonious|calm|tranquil|gentle|quiet|serene|tranquility|mild|soft)\b/,
  beauty: /\b(beautiful|beauty|elegant|elegance|graceful|grace|lovely|fine|fragrant|fragrance|pretty)\b/,
  joy: /\b(love|affection|joy|joyful|happy|happiness|delight|fortune|lucky|luck|blessing|blessed|celebrate|congratulate|felicity|auspicious|hope|wish)\b/,
  animals: /\b(dragon|tiger|crane|turtle|tortoise|horse|deer|bird|phoenix|hawk|eagle|swallow|butterfly|fish|carp|ox|bear|lion)\b/,
  land: /\b(mountain|mountains|peak|hill|field|fields|valley|rock|stone|island|cliff|plain|ridge|cape)\b/,
  treasure: /\b(jewel|gem|pearl|jade|gold|golden|silver|treasure|precious|crystal|lapis)\b/,
  arts: /\b(music|sound|song|sing|poem|poetry|verse|writing|letters|literature|picture|painting|melody|tone|chord|lute|harp)\b/,
};
const NUMBERS = new Set([..."一二三四五六七八九十百千万"]);
const BIRTH_ORDER = /^(?:.*(?:太郎|一郎|次郎|二郎|三郎|四郎|五郎|六郎|七郎|八郎|九郎|十郎)|(?:長|次|三|四|五)(?:男|郎|雄|夫)|.*(?:一|二|三|四|五)$)/;
const themesOfKanji = new Map();
const shortMeaning = (ch) => {
  const m = KANJI_INFO.get(ch)?.meaning;
  if (!m) return "";
  const glosses = m.replace(/\([^)]*\)/g, "").split(/[;,]/).map((g) => g.trim()).filter((g) => g && !/surname|radical|kangxi|japanese|chinese|used in|variant|same as|phonetic|interj|\bKorean\b/i.test(g));
  let out = "";
  for (const g of glosses) {
    if (out && (out + ", " + g).length > 32) break;
    out = out ? `${out}, ${g}` : g;
  }
  return out;
};
for (const ch of new Set(ALL.flatMap((e) => [...e.kanji]))) {
  const meaning = ` ${shortMeaning(ch).toLowerCase()} `;
  const tags = Object.entries(THEMES).filter(([, re]) => re.test(meaning)).map(([t]) => t);
  if (NUMBERS.has(ch)) tags.push("numbers");
  themesOfKanji.set(ch, tags);
}
const THEME_KEYS = [...Object.keys(THEMES), "numbers", "birth-order"];
const themesOf = (e, isGiven) => {
  const set = new Set([...e.kanji].flatMap((ch) => themesOfKanji.get(ch) ?? []));
  if (isGiven && BIRTH_ORDER.test(e.kanji)) set.add("birth-order");
  return THEME_KEYS.map((t, i) => (set.has(t) ? i.toString(36) : "")).join("");
};

// ---------- write ----------
const HEADER = (what) => `// Made by scripts/build-data.mjs from ${what}. Do not edit; run \`pnpm data\`.\n`;
const reading = (e) => (e.parts && e.parts.length > 1 ? e.parts.join(".") : e.kana);
const nums = (arr) => {
  let last = arr.length;
  while (last > 0 && arr[last - 1] === 0) last--;
  return arr.slice(0, last).map((n) => (n ? n.toString(36) : "")).join(",");
};
// surname line: kanji|reading (dots between kanji)|count|regions|themes   given line: kanji|reading|male|female|decades|themes
const surnameLine = (e) => [e.kanji, reading(e), e.count.toString(36), nums(e.regions), themesOf(e, false)].join("|");
const givenLine = (e) => [e.kanji, reading(e), e.m.toString(36), e.f.toString(36), nums(e.decades), themesOf(e, true)].join("|");
const WIKIDATA = "Wikidata (CC0 1.0): the names of Japanese people with a birth date and a name in kana (P1814), read on " + day;
function writeData(name, lines, what, licence) {
  const text = `${HEADER(what)}// ${licence}\nconst data: string = ${JSON.stringify(lines.join("\n"))};\nexport default data;\n`;
  writeFileSync(join(OUT, `${name}.ts`), text);
  return text.length;
}
const sizes = {};
sizes["surnames-core"] = writeData("surnames-core", SURNAMES.slice(0, CORE_SURNAMES).map(surnameLine), WIKIDATA, "Data: CC0 1.0.");
sizes["surnames-more"] = writeData("surnames-more", SURNAMES.slice(CORE_SURNAMES).map(surnameLine), WIKIDATA, "Data: CC0 1.0.");
const givenCore = [...GIVEN].sort((a, b) => b.count - a.count).slice(0, CORE_GIVEN);
const coreSet = new Set(givenCore);
// The core also keeps the most common names of each decade, so every era has its own names even when few notable people were born in it.
for (let d = 0; d < DECADES; d++) for (const e of [...GIVEN].sort((a, b) => b.decades[d] - a.decades[d]).slice(0, 60)) if (e.decades[d] >= 2) coreSet.add(e);
const GIVEN_CORE = GIVEN.filter((e) => coreSet.has(e));
sizes["given-core"] = writeData("given-core", GIVEN_CORE.map(givenLine), WIKIDATA, "Data: CC0 1.0.");
sizes["given-more"] = writeData("given-more", GIVEN.filter((e) => !coreSet.has(e)).map(givenLine), WIKIDATA, "Data: CC0 1.0.");

// kanji: meaning|strokes|list (j jōyō, n jinmeiyō, blank other)|name readings with counts
const listOf = (ch) => (KANJI_INFO.get(ch)?.joyo ? "j" : KANJI_INFO.get(ch)?.jinmeiyo ? "n" : "");
const kanjiLine = (ch) => {
  const info = KANJI_INFO.get(ch) ?? {};
  const reads = [...(nameReadings.get(ch) ?? new Map())].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([r, n]) => `${r}:${n.toString(36)}`).join(" ");
  return [ch, shortMeaning(ch), info.strokes ?? "", listOf(ch), reads, (info.readings ?? []).join(" ")].join("|");
};
const coreKanji = new Set([...SURNAMES.slice(0, CORE_SURNAMES), ...GIVEN_CORE].flatMap((e) => [...e.kanji]).filter((ch) => KANJI.test(ch) && ch !== "々"));
const allKanji = new Set([...ALL.flatMap((e) => [...e.kanji]), ...[...KANJI_INFO].filter(([, v]) => v.joyo || v.jinmeiyo).map(([k]) => k)].filter((ch) => KANJI.test(ch) && ch !== "々"));
const UNIHAN = "the Unicode Character Database's Unihan (kDefinition, kJapanese, kTotalStrokes, kJoyoKanji, kJinmeiyoKanji; Unicode License v3) and the readings real names in Wikidata use (CC0 1.0)";
const coreKanjiLine = (ch) => kanjiLine(ch).split("|").slice(0, 5).join("|");
sizes["kanji-core"] = writeData("kanji-core", [...coreKanji].sort().map(coreKanjiLine), UNIHAN, "Data: Unicode License v3 and CC0 1.0.");
sizes["kanji-all"] = writeData("kanji-all", [...allKanji].sort().map(kanjiLine), UNIHAN, "Data: Unicode License v3 and CC0 1.0.");
// the official lists, as two strings, for isNameKanji without the tables
const joyo = [...KANJI_INFO].filter(([, v]) => v.joyo).map(([k]) => k).sort().join("");
const jinmeiyo = [...KANJI_INFO].filter(([, v]) => v.jinmeiyo).map(([k]) => k).sort().join("");
// old and variant forms of kanji (異体字) that families keep in their names, each with the standard form: well-known pairs, kept only where Unihan
// also links the two (kJapaneseNewVariant, kJapaneseOldVariant, kSemanticVariant or kZVariant), so each pair has a source
const ITAIJI = "髙高﨑崎嵜崎碕崎邊辺邉辺齋斎齊斉澤沢濱浜濵浜廣広櫻桜國国德徳惠恵眞真學学實実壽寿榮栄圓円藏蔵淺浅嶋島嶌島冨富瀨瀬曾曽桒桑黑黒驒騨萬万與与條条傳伝佛仏龜亀戶戸槇槙晉晋竝並";
const variants = [];
for (let i = 0; i < [...ITAIJI].length; i += 2) {
  const [from, to] = [[...ITAIJI][i], [...ITAIJI][i + 1]];
  const near = (ch) => new Set([...(KANJI_INFO.get(ch)?.variants ?? []), ...[...KANJI_INFO].filter(([, v]) => (v.variants ?? []).includes(ch)).map(([k]) => k)]);
  // linked directly, or through one form between (邉 → 邊 → 辺)
  const linked = near(from).has(to) || [...near(from)].some((mid) => near(mid).has(to));
  if (linked) variants.push(from + to);
  else console.warn(`not linked in Unihan, left out: ${from} ${to}`);
}
const nameKanji = new Set(ALL.flatMap((e) => [...e.kanji]));
writeFileSync(
  join(OUT, "lists.ts"),
  `${HEADER(UNIHAN)}// Data: Unicode License v3. The lists themselves are the Ministry of Justice's (人名用漢字) and the Agency for Cultural Affairs' (常用漢字表).\n` +
    `/** The 常用漢字 (jōyō kanji), in code-point order. */\nexport const JOYO = ${JSON.stringify(joyo)};\n` +
    `/** The 人名用漢字 (jinmeiyō kanji), kanji allowed in names beyond the jōyō, in code-point order. */\nexport const JINMEIYO = ${JSON.stringify(jinmeiyo)};\n` +
    `/** Pairs of an old or variant form and the form it stands for (髙高). */\nexport const VARIANTS = ${JSON.stringify(variants.sort().join(""))};\n` +
    `/** The theme keys, in the order the data's theme letters count them. */\nexport const THEME_KEYS = ${JSON.stringify(THEME_KEYS)} as const;\n` +
    `/** The first decade the data's decade counts start at. */\nexport const FIRST_DECADE = ${FIRST_DECADE};\n` +
    `/** How many people of the source the counts were taken from. */\nexport const PEOPLE = ${usedPeople};\n`,
);

// ---------- JMnedict, for the opt-in entry ----------
let jm = null;
if (existsSync(join(SRC, "JMnedict.xml.gz"))) {
  const xml = gunzipSync(readFileSync(join(SRC, "JMnedict.xml.gz"))).toString("utf8");
  const created = /<!-- JMnedict created: (\d{4}-\d{2}-\d{2}) -->/.exec(xml)?.[1] ?? "";
  const byReading = new Map();
  let entries = 0;
  for (const m of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const body = m[1];
    const types = [...body.matchAll(/<name_type>&([a-z]+);<\/name_type>/g)].map((t) => t[1]);
    const kind = types.includes("surname") ? "s" : types.includes("fem") ? "f" : types.includes("masc") ? "m" : types.includes("given") ? "g" : null;
    if (!kind) continue;
    const kebs = [...body.matchAll(/<keb>([^<]+)<\/keb>/g)].map((k) => k[1]);
    const rebs = [...body.matchAll(/<reb>([^<]+)<\/reb>/g)].map((r) => toHira(r[1]));
    if (!rebs.length) continue;
    entries++;
    for (const r of rebs) {
      if (!isHira(r)) continue;
      if (!byReading.has(r)) byReading.set(r, { s: new Set(), m: new Set(), f: new Set(), g: new Set() });
      for (const k of kebs.length ? kebs : [r]) byReading.get(r)[kind].add(k);
    }
  }
  const lines = [...byReading].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([r, v]) => [r, [...v.s].join(","), [...v.m].join(","), [...v.f].join(","), [...v.g].join(",")].join("|").replace(/\|+$/, ""));
  const JM = `JMnedict (${created}), the property of the Electronic Dictionary Research and Development Group, used under CC BY-SA 4.0 and the Group's licence (https://www.edrdg.org/edrdg/licence.html)`;
  sizes.jmnedict = writeData("jmnedict", lines, JM, "Data: CC BY-SA 4.0. Copyright the Electronic Dictionary Research and Development Group.");
  jm = { created, entries, readings: byReading.size };
}

// ---------- the counts, for docs/coverage.md and the tests ----------
const total = (list) => list.reduce((n, e) => n + e.count, 0);
const surnamePeople = total(SURNAMES);
const coverage = (list, n) => (total(list.slice(0, n)) / Math.max(1, total(list))) || 0;
const sources = {};
if (existsSync(join(SRC, "sha256.json"))) Object.assign(sources, JSON.parse(readFileSync(join(SRC, "sha256.json"), "utf8")));
const decadePeople = new Array(DECADES).fill(0);
for (const e of GIVEN) e.decades.forEach((n, i) => (decadePeople[i] += n));
const stats = {
  built: day,
  people: { inWikidataFiles: people.size, split: split.length, used: usedPeople },
  surnames: { all: surnames.size, kept: SURNAMES.length, core: Math.min(CORE_SURNAMES, SURNAMES.length), coreShareOfPeople: Number(coverage(SURNAMES, CORE_SURNAMES).toFixed(4)), keptPeople: surnamePeople, aligned: SURNAMES.filter((e) => e.parts).length },
  given: { all: given.size, kept: GIVEN.length, core: GIVEN_CORE.length, aligned: GIVEN.filter((e) => e.parts).length, readings: new Set(GIVEN.map((e) => e.kana)).size, male: GIVEN.filter((e) => e.m > e.f).length, female: GIVEN.filter((e) => e.f > e.m).length },
  decades: Object.fromEntries(decadePeople.map((n, i) => [FIRST_DECADE + i * 10, n])),
  regions: ["hokkaido", "tohoku", "kanto", "chubu", "kansai", "chugoku", "shikoku", "kyushu", "okinawa"].map((r, i) => [r, SURNAMES.reduce((n, e) => n + e.regions[i], 0)]),
  kanji: { inNames: nameKanji.size, table: allKanji.size, core: coreKanji.size, joyo: [...joyo].length, jinmeiyo: [...jinmeiyo].length, variants: variants.length, withNameReadings: nameReadings.size },
  jmnedict: jm,
  bytes: sizes,
  sources,
};
writeFileSync("data/stats.json", `${JSON.stringify(stats, null, 2)}\n`);
console.log(JSON.stringify({ ...stats, sources: Object.keys(sources.sha256 ?? {}).length }, null, 2));
console.log("hash of the data:", createHash("sha256").update(readdirSync(OUT).sort().map((f) => readFileSync(join(OUT, f))).join("")).digest("hex").slice(0, 16));
