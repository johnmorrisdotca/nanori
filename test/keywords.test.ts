// The npm keywords stay a superset of every competing package's (read from the registry 2026-12-07), so people searching find this one.
// Left out on purpose: their brand names (gimei, seimei, type-gimei, node-gimei, browser-gimei) and "address" (no addresses here).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const COMPETITORS: Record<string, string[]> = {
  "nihon-name-generator": ["japanese", "names", "generator", "kanji", "romaji", "hiragana", "japanese-names", "name-generator", "japanese-culture", "anime", "manga", "random-names"],
  gimei: ["japanese", "name", "generator", "faker", "typescript", "random"],
  seimei: ["japanese", "name", "divider", "kanji", "family-name", "given-name", "parser", "nlp"],
  "seimei-split": ["japanese", "name", "split", "parser", "kanji"],
  enamdict: ["ja", "jp", "japanese", "romaji", "language"],
  "romaji-name": ["ja", "jp", "japanese", "romaji", "language"],
  "type-gimei": ["dummy-data", "japanese", "ダミー", "日本語"],
  "faker-ja-with-kana": ["faker", "japanese", "names", "kana", "kanji", "hepburn"],
};

test("the keywords hold every competitor's", () => {
  const keywords = new Set((JSON.parse(readFileSync("package.json", "utf8")) as { keywords: string[] }).keywords);
  for (const [name, list] of Object.entries(COMPETITORS)) for (const word of list) assert.ok(keywords.has(word), `"${word}" (from ${name}) is missing from package.json keywords`);
});
