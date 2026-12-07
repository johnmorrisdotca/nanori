import assert from "node:assert/strict";
import { test } from "node:test";
import { checkReading, search, toRomaji, waysToWrite } from "../src/index.ts";
import { dictionaryWaysToWrite, isDictionaryName } from "../src/jmnedict.ts";
import { compareReadings, isHiragana, isKatakana, normalizeKana, normalizeWidth, sortByReading, toHalfWidthKatakana, toHiragana, toKatakana } from "../src/kana.ts";

test("hiragana and katakana turn into each other", () => {
  assert.equal(toKatakana("さとう たろう"), "サトウ タロウ");
  assert.equal(toHiragana("サトウ ヴ"), "さとう ゔ");
  assert.equal(toKatakana("佐藤"), "佐藤");
});

test("half-width katakana, both ways, with voiced sounds as two characters", () => {
  assert.equal(toHalfWidthKatakana("がっこう ぱん"), "ｶﾞｯｺｳ ﾊﾟﾝ");
  assert.equal(normalizeWidth("ｶﾞｯｺｳ　ﾊﾟﾝ ＡＢＣ１"), "ガッコウ パン ABC1");
  assert.equal(normalizeWidth("髙橋 﨑"), "髙橋 﨑", "kanji are never changed");
});

test("gojūon order: plain before voiced before half-voiced, small kana as large", () => {
  assert.deepEqual(["わたなべ", "がとう", "かとう", "かどう", "あべ", "いとう"].sort(compareReadings), ["あべ", "いとう", "かとう", "かどう", "がとう", "わたなべ"]);
  assert.deepEqual(sortByReading([{ r: "ハヤシ" }, { r: "あおき" }], (x) => x.r).map((x) => x.r), ["あおき", "ハヤシ"]);
  assert.ok(compareReadings("はっとり", "はつとり") < 0);
});

test("script tests", () => {
  assert.ok(isHiragana("さくら") && !isHiragana("サクラ") && isKatakana("サクラ") && !isKatakana(""));
});


test("conversion, sorting and both lookups share canonical kana", () => {
  const canonical = "すずき";
  const names = waysToWrite(canonical);
  assert.ok(names.some((name) => name.kanji === "鈴木"));
  assert.ok(isDictionaryName("鈴木", canonical));
  for (const reading of ["すゞき", "スヾキ", "スス\u3099キ", "ｽｽﾞｷ"]) {
    assert.equal(normalizeKana(reading), canonical);
    assert.equal(toRomaji(reading), toRomaji(canonical));
    assert.equal(compareReadings(reading, canonical), 0);
    assert.deepEqual(waysToWrite(reading), names);
    assert.deepEqual(search(reading), search(canonical));
    assert.equal(checkReading("鈴木", reading).verdict, "known");
    assert.ok(dictionaryWaysToWrite(reading).some((name) => name.kanji === "鈴木"));
    assert.ok(isDictionaryName("鈴木", reading));
  }
  assert.equal(normalizeKana("すゞゝ"), "すずす");
  assert.equal(normalizeKana("﨑・髙"), "﨑・髙");
  assert.equal(toRomaji(["す", "ゞき"]), "suzuki");
});
