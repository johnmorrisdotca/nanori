// At most forty keywords, none twice, keeping the words people search name packages by.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "vitest";

const CORE = ["japanese", "japanese-names", "name-generator", "faker", "test-data", "kanji", "kana", "romaji", "furigana", "name-parser"];

test("the keywords are few and hold the core words", () => {
  const keywords = (JSON.parse(readFileSync("package.json", "utf8")) as { keywords: string[] }).keywords;
  assert.ok(keywords.length <= 40, `${keywords.length} keywords; at most 40`);
  assert.equal(new Set(keywords).size, keywords.length);
  for (const word of CORE) assert.ok(keywords.includes(word), `"${word}" is missing from package.json keywords`);
});
