import assert from "node:assert/strict";
import { test } from "vitest";
import { dictionaryReadings, dictionaryStats, dictionaryWaysToWrite, isDictionaryName } from "../src/jmnedict.ts";

test("dictionary lookups normalize kana width and filter spellings by kind", () => {
  const surnames = dictionaryWaysToWrite(" ﾊﾔｼ ", { kind: "family" });
  assert.deepEqual(surnames, dictionaryWaysToWrite("hayashi", { kind: "family" }));
  assert.deepEqual(surnames.find(({ kanji }) => kanji === "林"), { kanji: "林", hiragana: "はやし", romaji: "hayashi", kind: "family" });
  assert.deepEqual(dictionaryWaysToWrite("123"), []);
});

test("reverse dictionary lookups keep the attested reading and kind together", () => {
  const readings = dictionaryReadings(" 林 ", { kind: "family" });
  assert.ok(readings.some(({ hiragana }) => hiragana === "はやし"));
  assert.ok(readings.every(({ kind }) => kind === "family"));
  assert.ok(isDictionaryName("林"));
  assert.ok(isDictionaryName("林", "ハ ヤシ"));
  assert.ok(!isDictionaryName("林", "はると"));
  assert.deepEqual(dictionaryReadings("123"), []);
  const { readings: count, spellings } = dictionaryStats();
  assert.ok(count > 0 && spellings > count);
});

test("a written name is found whatever its width or selector", () => {
  assert.deepEqual(dictionaryReadings("辻\u{e0100}"), dictionaryReadings("辻"));
  assert.deepEqual(dictionaryReadings("みす\u3099き"), dictionaryReadings("みずき"));
  assert.ok(dictionaryReadings("みずき").length);
});

test("readings written with the repeat marks are kept", () => {
  assert.ok(dictionaryReadings("すゞゑ").length > 0);
});
