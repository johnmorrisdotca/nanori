import assert from "node:assert/strict";
import { test } from "vitest";
import { fromRomaji, romajiKey, toRomaji, type RomajiStyle } from "../src/romaji.ts";
import { people, waysToWrite } from "../src/full.ts";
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

test("keyboard romaji keeps the spellings used in typed reading searches", () => {
  const style: RomajiStyle = "keyboard";
  const readings = [
    ["とうきょう", "toukyou"],
    ["じゅうどう", "juudou"],
    ["おおさか", "oosaka"],
    ["おねえさん", "oneesan"],
    ["がっこう", "gakkou"],
    ["ニッシ", "nisshi"],
    ["まっちゃ", "matcha"],
    ["いっちょう", "itchou"],
    ["あっ、そう", "a,sou"],
    ["さん", "san"],
    ["さんぽ", "sanpo"],
    ["ほんま", "honma"],
    ["はんのう", "hannou"],
    ["んん", "nn"],
    ["じゅんいち", "jun'ichi"],
    ["しんよう", "shin'you"],
    ["げーむ　ゲーム", "ge-mu geemu"],
    ["シューズ", "shuuzu"],
    ["トーキョー", "tookyoo"],
    ["ウィンドウ", "uindou"],
    ["お茶を飲む", "o茶wo飲mu"],
    ["-た.べる・ABC", "-ta.beru/ABC"],
    ["一ヶ月", "一ヶ月"],
    ["ゐゑ", "wiwe"],
    ["ｹﾞｰﾑ", "ｹﾞｰﾑ"],
    ["", ""],
  ] as const;
  for (const [kana, romaji] of readings) {
    assert.equal(toRomaji(kana, style), romaji, kana);
  }
  assert.equal(toRomaji(["とうき", "ょう"], style), "toukyou");
  assert.equal(toRomaji(["じゅん", "いち"], style), "jun'ichi");
  assert.equal(toRomaji([], style), "");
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

test("kunrei and Nihon-shiki keep the sounds of fa and tsa", () => {
  for (const style of ["kunrei", "nihon-shiki"] as const) assert.deepEqual(["ふぁ", "つぁ", "ふ", "つ", "しゃ", "ち", "じょ"].map((k) => toRomaji(k, style)), ["fa", "tsa", "hu", "tu", "sya", "ti", "zyo"], style);
});

test("a curly apostrophe and a mark stored apart are read", () => {
  assert.equal(fromRomaji("Jun’ichi"), "じゅんいち");
  assert.equal(fromRomaji("O\u0304no"), "おうの");
  assert.deepEqual(waysToWrite("Jun’ichi"), waysToWrite("Jun'ichi"));
});

test("a long reading is written in time that grows with its length", () => {
  const started = performance.now();
  assert.equal(toRomaji("か".repeat(600000)).length, 1200000);
  assert.ok(performance.now() - started < 3000);
});

test("a long-sound mark with no vowel before it writes nothing", () => {
  assert.equal(toRomaji("ーば"), "ba");
});

test("Kunrei spellings in a name, and tsa, tsi, tse, tso", () => {
  assert.deepEqual(["tu", "ti", "si", "hu", "zi", "matumoto", "tsa", "tsi", "tse", "tso", "twu", "thi"].map(fromRomaji), ["つ", "ち", "し", "ふ", "じ", "まつもと", "つぁ", "つぃ", "つぇ", "つぉ", "とぅ", "てぃ"]);
  assert.ok(waysToWrite("matumoto").some((n) => n.kanji === "松本"));
});
