import assert from "node:assert/strict";
import { test } from "vitest";
import { checkGivenName, checkReading, edgeCases, formatName, kanjiInfo, kanjiList, person, readingsOf, ruby, sameName, search as searchCore, splitName, toCSV, toJSON, toSQL, toStandardForms, waysToWrite, generateFullNames, generateSurnames, getStats, fakerPerson } from "../src/index.ts";
import { search } from "../src/full.ts";

test("split a full name with no space", () => {
  assert.deepEqual(splitName("山田太郎"), { family: "山田", given: "太郎", familyReading: "やまだ", givenReading: "たろう", confidence: splitName("山田太郎")!.confidence });
  assert.equal(splitName("佐藤 健")!.confidence, 1);
  assert.equal(splitName("佐々木健一", "ささきけんいち")!.family, "佐々木");
});

test("ways to write a reading, and readings of a written name", () => {
  const kiyoshi = waysToWrite("Kiyoshi");
  assert.ok(kiyoshi.length >= 3 && kiyoshi.some((s) => s.kanji === "清"));
  assert.deepEqual(waysToWrite("きよし").map((s) => s.kanji), kiyoshi.map((s) => s.kanji));
  assert.equal(waysToWrite("Satoh", { kind: "family" })[0]!.kanji, "佐藤");
  assert.equal(readingsOf("林", { kind: "family" })[0]!.hiragana, "はやし");
});

test("furigana checks: known, plausible, unlikely", () => {
  assert.equal(checkReading("佐藤", "サトウ").verdict, "known");
  assert.equal(checkReading("佐藤", "さとう", "family").parts?.map((p) => p.reading).join("|"), "さ|とう");
  assert.equal(checkReading("佐藤", "たなか").verdict, "unlikely");
});

test("the law on given-name characters", () => {
  assert.equal(checkGivenName("翔太").ok, true);
  assert.equal(checkGivenName("さくら").ok, true);
  assert.deepEqual(checkGivenName("髙子").problems.map((p) => p.char), ["髙"]);
});

test("old forms of kanji", () => {
  assert.equal(toStandardForms("髙橋"), "高橋");
  assert.ok(sameName("髙橋", "高橋") && sameName("山﨑", "山崎") && !sameName("高橋", "高田"));
});

test("edge cases are real names and cover the hard kinds", () => {
  const cases = edgeCases();
  assert.ok(cases.length >= 12, String(cases.length));
  assert.ok(cases.some((c) => c.name.kanji.includes("々")));
  assert.ok(cases.some((c) => c.name.romaji.includes("'")));
});

test("formatting: order, scripts, honorifics, ruby, CSV and SQL", () => {
  const p = person({ seed: "fmt", today: "2026-12-06" });
  assert.equal(formatName(p), `${p.family.kanji} ${p.given.kanji}`);
  assert.equal(formatName(p, { script: "romaji" }), `${p.given.romaji} ${p.family.romaji}`);
  assert.equal(formatName(p, { part: "family", honorific: "san" }), `${p.family.kanji}さん`);
  assert.equal(formatName(p, { script: "ascii", part: "family", honorific: "sensei" }), `${p.family.ascii}-sensei`);
  assert.match(ruby(p.family), /^<ruby>.*<rt>.*<\/rt>.*<\/ruby>$/);
  assert.match(toCSV([p]), /^family_kanji,given_kanji,/);
  assert.equal(toCSV([p]).split("\r\n").length, 3);
  assert.match(toSQL([p], { table: "users" }), /^INSERT INTO users \(/);
  assert.throws(() => toSQL([p], { table: "x; drop" }), /plain SQL name/);
  assert.equal(toSQL([{ ...p, family: { ...p.family, kanji: "O'Neil" } }]).includes("'O''Neil'"), true);
});

test("ruby preserves per-kanji, whole-name and kana-only output", () => {
  const satou = search("佐藤").find((name) => name.kanji === "佐藤" && name.hiragana === "さとう")!;
  const asuka = search("明日香").find((name) => name.kanji === "明日香" && name.hiragana === "あすか");
  const inoue = search("井ノ上").find((name) => name.kanji === "井ノ上" && name.hiragana === "いのうえ")!;
  const yukari = search("ゆかり").find((name) => name.kanji === "ゆかり")!;
  assert.ok(asuka && "gender" in asuka);
  assert.equal(ruby(satou), "<ruby>佐<rt>さ</rt>藤<rt>とう</rt></ruby>");
  assert.equal(ruby(asuka), "<ruby>明日香<rt>あすか</rt></ruby>");
  assert.equal(ruby(inoue), "<ruby>井<rt>い</rt></ruby>ノ<ruby>上<rt>うえ</rt></ruby>");
  assert.equal(ruby(yukari), "ゆかり");
  assert.equal(ruby({ family: satou, given: asuka }, { kana: "katakana", separator: " & " }),
    "<ruby>佐<rt>サ</rt>藤<rt>トウ</rt></ruby> &amp; <ruby>明日香<rt>アスカ</rt></ruby>");
});

test("the old package's API still works, without its cap of ten", () => {
  assert.equal(generateSurnames({ count: 25, seed: 1 }).length, 25);
  const full = generateFullNames({ count: 3, gender: "female", seed: 2 });
  assert.ok(full.every((n) => n.gender === "female" && n.kanji.includes(" ") && typeof n.meaning === "string"));
  assert.ok(getStats().surnames > 1000);
});

test("a faker-style person", () => {
  const f = fakerPerson({ seed: 1, script: "romaji" });
  assert.match(f.fullName(), /^[A-Z][^ ]+ [A-Z]/);
  assert.match(fakerPerson({ seed: 1 }).lastName(), /^[\p{Script=Han}々ヶノ]+$/u);
});

test("exporters keep column order, quote punctuation and handle empty input", () => {
  const original = person({ seed: "fixture", today: "2026-12-07" });
  const fixture = { ...original, family: { ...original.family, romaji: 'A,"B"\nC' } };
  assert.equal(toCSV([fixture], { columns: ["age", "family_romaji"] }), `age,family_romaji\r\n${fixture.age},"A,""B""\nC"\r\n`);
  assert.equal(toCSV([], { columns: ["age"] }), "age\r\n");
  assert.equal(toCSV([]), toCSV([fixture]).split("\r\n")[0] + "\r\n");
  assert.equal(toJSON([], { indent: 0 }), "[]");
  assert.deepEqual(JSON.parse(toJSON([fixture], { full: true, indent: 0 })), [fixture]);
  assert.equal(toSQL([], { table: "fixtures.people" }), "");
  assert.equal(toSQL([fixture], { table: "fixtures.people", columns: ["age"] }), `INSERT INTO fixtures.people (age) VALUES\n  (${fixture.age});\n`);
});

test("formatting keeps the caller's script, order and honorific", () => {
  const p = person({ seed: "fixture", today: "2026-12-07" });
  assert.equal(formatName(p, { order: "western", separator: "・", honorific: "sama" }), `${p.given.kanji}・${p.family.kanji}様`);
  assert.equal(formatName(p, { order: "japanese", script: "romaji", honorific: "kun" }), `${p.family.romaji} ${p.given.romaji}-kun`);
  assert.equal(formatName(p, { part: "given", script: "passport", honorific: "chan" }), `${p.given.passport}-CHAN`);
  assert.equal(formatName(p, { part: "given", script: "hiragana", honorific: "sensei" }), `${p.given.hiragana}せんせい`);
  assert.equal(formatName(p, { part: "family", script: "katakana", honorific: "san" }), `${p.family.katakana}サン`);
  assert.throws(() => formatName(p, { honorific: "invalid" as never }), /unknown honorific/);
  assert.match(ruby(p.family, { kana: "katakana" }), /<rt>[ァ-ヺー]+<\/rt>/);
});

test("name search finds sourced kanji meanings and respects the result limit", () => {
  const hits = searchCore(" Cherry blossom ", { kind: "family", limit: 3 });
  assert.equal(hits.length, 3);
  assert.ok(hits.some(({ kanji }) => kanji === "桜"));
  assert.ok(hits.every(({ kind, parts }) => kind === "family" && parts.some(({ meaning }) => meaning?.includes("cherry blossom"))));
  assert.deepEqual(searchCore("forest("), []);
  assert.deepEqual(searchCore(" "), []);
});

test("long input is answered in time that grows with its length", () => {
  const started = performance.now();
  assert.equal(checkReading("七".repeat(40), `${"な".repeat(60)}ぬ`).verdict, "unlikely");
  assert.equal(checkReading("山".repeat(20000), "やま".repeat(20000)).verdict, "unlikely");
  assert.ok(splitName("山".repeat(20000)));
  assert.ok(splitName("山田太郎", "か".repeat(100000)));
  assert.ok(splitName("山".repeat(2000), "やま".repeat(2000)));
  assert.ok(performance.now() - started < 4000);
});

test("search takes a very long query and refuses a limit that is no count", () => {
  assert.deepEqual(searchCore("a".repeat(100000)), []);
  for (const limit of [-1, 1.5, Number.NaN]) assert.throws(() => searchCore("moon", { limit }), /limit must be/);
  assert.equal(searchCore("moon", { limit: 0 }).length, 0);
});

test("a variation selector does not make it another name", () => {
  const katsuragi = "葛\u{e0100}城";
  assert.deepEqual(readingsOf(katsuragi), readingsOf("葛城"));
  assert.equal(checkReading(katsuragi, "かつらぎ").verdict, checkReading("葛城", "かつらぎ").verdict);
  assert.ok(sameName(katsuragi, "葛城"));
  assert.ok(sameName("髙\ufe00橋", "高橋"));
  assert.equal(toStandardForms("髙\ufe00橋"), "高橋");
  assert.equal(toStandardForms(katsuragi), katsuragi);
  assert.equal(checkGivenName("葛\u{e0100}").ok, true);
  const split = splitName(`${katsuragi}太郎`);
  assert.deepEqual([split?.family, split?.given], [katsuragi, "太郎"]);
  assert.deepEqual([kanjiList("葛\u{e0100}"), kanjiInfo("葛\u{e0100}")?.char], ["joyo", "葛"]);
});

test("width and a voicing mark stored apart do not make it another name", () => {
  assert.ok(sameName("ﾀﾞｲｽｹ", "ダイスケ"));
  assert.ok(sameName("か\u3099く", "がく"));
  assert.equal(checkGivenName("か\u3099く").ok, true);
});

test("a kanji is one character", () => {
  for (const text of ["", "亜哀", "高橋"]) assert.deepEqual([kanjiList(text), kanjiInfo(text)], ["other", null], text);
});

test("an unknown title, script or column is refused, not written as undefined", () => {
  const p = person({ seed: "a", today: "2026-12-07" });
  assert.throws(() => formatName(p, { honorific: "constructor" as "san" }), RangeError);
  assert.throws(() => formatName(p, { script: "kana" as "kanji" }), RangeError);
  assert.throws(() => toCSV([p], { columns: ["familyKanji" as "family_kanji"] }), RangeError);
  assert.throws(() => toSQL([p], { columns: ["1); drop" as "family_kanji"] }), RangeError);
  assert.throws(() => toSQL([p], { columns: [] }), RangeError);
});

test("a long spaced name with a reading, and a long name without one, are split at once", () => {
  const started = performance.now();
  assert.ok(splitName(`${"山".repeat(25000)} ${"田".repeat(25000)}`, "や".repeat(50000)));
  assert.ok(splitName("山".repeat(30000)));
  assert.ok(performance.now() - started < 3000);
});

test("an old form is split like the new, and the answer keeps it", () => {
  for (const [full, family, given] of [["黑田清輝", "黑田", "清輝"], ["戶田恵梨香", "戶田", "恵梨香"]] as const) {
    const found = splitName(full)!;
    assert.deepEqual([found.family, found.given], [family, given], full);
  }
  assert.equal(splitName("黑田清輝", "くろだせいき")!.familyReading, "くろだ");
});
