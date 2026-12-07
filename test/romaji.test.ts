import assert from "node:assert/strict";
import { test } from "node:test";
import { fromRomaji, romajiKey, toRomaji } from "../src/romaji.ts";
import { people } from "../src/full.ts";
import given from "../src/data/given-core.ts";
import surnames from "../src/data/surnames-core.ts";

test("Hepburn with long-vowel marks, joined only inside one kanji's reading", () => {
  assert.equal(toRomaji(["さ", "とう"]), "satō");
  assert.equal(toRomaji(["おお", "の"]), "ōno");
  assert.equal(toRomaji(["い", "のうえ"]), "inoue");
  assert.equal(toRomaji(["ゆう", "すけ"]), "yūsuke");
  assert.equal(toRomaji("けいこ"), "keiko");
  assert.equal(toRomaji("じゅんいち"), "jun'ichi");
  assert.equal(toRomaji("はっとり"), "hattori");
  assert.equal(toRomaji("いっちょう"), "itchō");
});

test("ASCII and passport styles", () => {
  assert.equal(toRomaji(["さ", "とう"], "ascii"), "sato");
  assert.equal(toRomaji(["ほん", "ま"], "passport"), "HOMMA");
  assert.equal(toRomaji("なんば", "passport"), "NAMBA");
  assert.equal(toRomaji("じゅんいち", "passport"), "JUNICHI");
});

// Ministry of Foreign Affairs passport table and examples: https://www.ezairyu.mofa.go.jp/passport/hebon.html
test("passport profile follows the official spelling examples", () => {
  const fixtures = [
    ["ナンバ", "NAMBA"], ["ホンマ", "HOMMA"], ["サンペイ", "SAMPEI"],
    ["キッカワ", "KIKKAWA"], ["ホッチ", "HOTCHI"], ["ハッチョウ", "HATCHO"],
    ["サリー", "SARI"], ["ニイナ", "NIINA"], ["ヒュウガ", "HYUGA"],
    ["コウタ", "KOTA"], ["オオコウチ", "OKOCHI"], ["タカトオ", "TAKATOO"],
    ["タカトウ", "TAKATO"], ["ヴィヴィアン", "BIBIAN"], ["シェ", "SHIE"],
    ["ファ", "FUA"], ["デュ", "DEYU"], ["ウィ", "UI"],
  ];
  for (const [kana, romaji] of fixtures) {
    assert.equal(toRomaji(kana!, "hepburn-passport"), romaji, kana);
    assert.equal(toRomaji(kana!, "passport"), romaji, kana);
  }
});

test("named profiles distinguish the same reading", () => {
  const kana = "しちつふじぢづを";
  assert.equal(toRomaji(kana, "modified-hepburn"), "shichitsufujijizuo");
  assert.equal(toRomaji(kana, "kunrei"), "sitituhuzizizuo");
  assert.equal(toRomaji(kana, "nihon-shiki"), "sitituhuzididuwo");
  assert.equal(toRomaji("はっちょう", "kunrei"), "hattyô");
  assert.equal(toRomaji("ぢゃ", "nihon-shiki"), "dya");
  assert.equal(toRomaji("サリー", "modified-hepburn"), "sarī");
});

test("romaji however typed gives one key", () => {
  for (const typed of ["Satō", "Satou", "Satoh", "SATO", "sato"]) assert.equal(romajiKey(typed), "sato");
  assert.equal(romajiKey("Homma"), romajiKey("Honma"));
});

test("every reading in the data round-trips: its romaji reads back to the same kana (ō may be おう or おお, zu ず or づ)", () => {
  const long: Record<string, string> = { あ: "あかさたなはまやらわがざだばぱゃ", い: "いきしちにひみりぎじぢびぴ", う: "うくすつぬふむゆるぐずづぶぷゅ", え: "えけせてねへめれげぜでべぺ", う2: "おこそとのほもよろをごぞどぼぽょ" };
  const vowel = (ch: string) => Object.entries(long).find(([, row]) => row.includes(ch))?.[0].slice(0, 1) ?? "";
  const key = (kana: string) => kana.replace(/(.)ー/g, (_, ch: string) => ch + vowel(ch)).replace(/([おこそとのほもよろごぞどぼぽょ])お/g, "$1う").replace(/づ/g, "ず").replace(/ぢ/g, "じ").replace(/を/g, "お");
  let n = 0;
  for (const table of [surnames, given])
    for (const line of table.split("\n")) {
      const pieces = line.split("|")[1]!.split(".");
      const romaji = toRomaji(pieces);
      const kana = fromRomaji(romaji);
      assert.ok(kana, `${pieces.join("")} → ${romaji} does not read back`);
      assert.equal(key(kana!), key(pieces.join("")), `${pieces.join("")} → ${romaji} → ${kana}`);
      n++;
    }
  assert.ok(n > 4000);
});

test("whole people's names romanise without stray kana", () => {
  for (const p of people({ count: 500, seed: "romaji", today: "2026-12-06" })) assert.match(p.name.ascii, /^[A-Z][a-z']+ [A-Z][a-z']+$/, p.name.kanji);
});
