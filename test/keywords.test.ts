// The npm keywords stay a superset of every competing package's honest terms (npm, PyPI and RubyGems read 2026-12-07; RubyGems has no
// keywords, so a gem counts by its summary's words and its repository's topics), so people searching any registry find this one.
// Left out on purpose: other packages' names (gimei, seimei, type-gimei, node-gimei, browser-gimei, namedivider, names-dataset, kakasi),
// features this package does not have (address, okurigana, named-entity-recognition, pandas, factory), and other languages' words (cjk,
// unihan as a keyword, python, ruby, php, golang).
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
  "jinmeiyo-kanji": ["jinmei", "name", "kanji", "japanese"],
  "joyo-kanji": ["joyo", "kanji", "japanese"],
  kuroshiro: ["japanese", "language", "convert", "converter", "kanji", "hiragana", "katakana", "kana", "romaji", "furigana", "hepburn"],
  "japanese-string-utils": ["japanese", "hiragana", "katakana", "kanji", "zenkaku", "hankaku", "convert"],
  "@johnmorrisdotca/jisho": ["japanese", "kanji", "jinmeiyo-kanji", "joyo-kanji", "kana", "romaji", "reading", "readings", "dataset"],
  "@johnmorrisdotca/hikidashi": ["japanese", "nihongo", "japanese-era", "furigana", "reading", "kanji"],
  "gimei (PyPI)": ["name", "random"],
  "faker (PyPI)": ["faker", "fixtures", "data", "test", "mock", "generator", "fake-data", "test-data-generator", "faker-generator"],
  "mimesis (PyPI)": ["data", "dummy", "fake", "faker", "fixtures", "generate", "mock", "testing", "synthetic-data", "test-data"],
  "jaconv (PyPI)": ["hiragana", "katakana", "hankaku", "zenkaku", "transliteration", "japanese-kana"],
  "names-dataset (PyPI)": ["dataset", "name"],
  "gimei (RubyGems, summary)": ["random", "japanese", "name", "generator"],
  "faker-japanese-name (RubyGems, summary)": ["japanese", "family-name", "given-name", "kana", "gender"],
  "japanese-name (RubyGems, summary)": ["japanese", "kanji", "hiragana", "romaji", "ascii"],
  "namae2romaji (RubyGems, summary)": ["kana", "romaji", "passport"],
  "gimei-cli (GitHub topics)": ["generator", "command-line-tool"],
};

test("the keywords hold every competitor's", () => {
  const keywords = new Set((JSON.parse(readFileSync("package.json", "utf8")) as { keywords: string[] }).keywords);
  for (const [name, list] of Object.entries(COMPETITORS)) for (const word of list) assert.ok(keywords.has(word), `"${word}" (from ${name}) is missing from package.json keywords`);
});
