import assert from "node:assert/strict";
import { test } from "vitest";
import { person, search } from "../src/full.ts";
import { findNames, NANORI_TAGS, nameTagsMatching, tagsOfName, type NameTagId } from "../src/tags.ts";

test("every tag is named in both languages and no two share a search word", () => {
  const owner = new Map<string, NameTagId>();
  for (const tag of NANORI_TAGS) {
    assert.ok(tag.name.en && tag.name.ja && tag.words.en.length && tag.words.ja.length, tag.id);
    assert.match(tag.reading, /^[ぁ-ゖー]+$/, tag.id);
    for (const word of [tag.id, tag.name.en, tag.name.ja, tag.reading, ...tag.words.en, ...tag.words.ja].map((w) => w.toLowerCase())) {
      assert.equal(owner.get(word) ?? tag.id, tag.id, word);
      owner.set(word, tag.id);
    }
  }
});

test("every name is tagged and every tag is used", () => {
  const used = new Set<NameTagId>();
  const names = [...findNames("family name", { limit: Infinity }), ...findNames("given name", { limit: Infinity })];
  for (const name of names) {
    const tags = tagsOfName(name);
    assert.ok(tags.includes(name.kind === "family" ? "family-name" : "given-name"), name.kanji);
    for (const tag of tags) used.add(tag);
  }
  assert.ok(names.length > 20000, String(names.length));
  assert.deepEqual(NANORI_TAGS.map((tag) => tag.id).filter((id) => !used.has(id)), []);
});

test("a phrase in either language names its tags", () => {
  assert.deepEqual(nameTagsMatching("Okinawan surnames").sort(), ["family-name", "okinawa"]);
  assert.deepEqual(nameTagsMatching("平成の名前"), ["heisei"]);
  assert.deepEqual(nameTagsMatching("names with uncommon kanji"), ["uncommon-kanji"]);
  assert.deepEqual(nameTagsMatching("沖縄の苗字").sort(), ["family-name", "okinawa"]);
  for (const tag of NANORI_TAGS) for (const word of [tag.name.en, tag.name.ja]) assert.ok(nameTagsMatching(word).includes(tag.id), word);
});

test("a search finds names by kind, and by kind and text together", () => {
  for (const query of ["Okinawan surnames", "平成の名前", "names with uncommon kanji"]) assert.ok(findNames(query).length > 0, query);
  assert.ok(findNames("Okinawan surnames").some((name) => name.kanji === "金城"));
  assert.ok(findNames("沖縄の金城").every((name) => name.kanji === "金城"));
  assert.ok(findNames("沖縄の金城").length > 0);
  assert.deepEqual(findNames("zzqxv"), []);
  assert.deepEqual(findNames("平成の zzqxv"), []);
  assert.deepEqual(findNames("佐藤"), search("佐藤"));
});

test("each reading of one written name keeps its own evidence", () => {
  const readings = findNames("金城", { kind: "family" });
  const kinjo = readings.find((name) => name.hiragana === "きんじょう")!;
  const kaneshiro = readings.find((name) => name.hiragana === "かねしろ")!;
  assert.ok(tagsOfName(kinjo).includes("okinawa"));
  assert.ok(!tagsOfName(kaneshiro).includes("okinawa"));
  assert.deepEqual(tagsOfName({ kind: "family", kanji: "金城", hiragana: "ないよみ" }), []);
});

test("an era tag rests on when the bearers were born", () => {
  assert.ok(findNames("大正の名前", { limit: 20 }).every((name) => name.kind === "given" && tagsOfName(name).includes("taisho")));
  assert.ok(!findNames("令和の名前").some((name) => name.kanji === "トメ"));
});

test("a theme comes from what the kanji means in a name", () => {
  const themes = (kanji: string, kind: "family" | "given") => search(kanji, { kind }).find((name) => name.kanji === kanji)!.themes as string[];
  assert.ok(!themes("和子", "given").includes("plants"));
  assert.ok(themes("熊谷", "family").includes("animals"));
  assert.ok(!themes("熊谷", "family").includes("light"));
  assert.ok(!themes("小倉", "family").includes("sea"));
  assert.ok(themes("小泉", "family").includes("water"));
  assert.ok(!themes("小泉", "family").includes("seasons"));
  assert.ok(!themes("武田", "family").includes("strength"));
  assert.ok(!themes("吉野", "family").includes("joy"));
  assert.ok(!findNames("祥一", { kind: "given" }).find((name) => name.hiragana === "よしかず")!.themes.includes("birth-order"));
  assert.ok(themes("和泉", "family").includes("water"));
  assert.ok(!themes("和泉", "family").includes("peace"));
  assert.ok(person({ themes: ["peace"], seed: 1 }).given.themes.includes("peace"));
});

test("findNames refuses a limit that is no count", () => {
  assert.throws(() => findNames("sea", { limit: -1 }), /limit must be/);
});
