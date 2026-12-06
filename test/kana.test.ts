import assert from "node:assert/strict";
import { test } from "node:test";
import { compareReadings, isHiragana, isKatakana, normalizeWidth, sortByReading, toHalfWidthKatakana, toHiragana, toKatakana } from "../src/kana.ts";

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
