// The generated docs are up to date with what they are made from, and every demo string has both languages.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { WORDS } from "../scripts/words.ts";

test("every demo string is in English and Japanese, and listed in docs/strings-ja.md", () => {
  assert.deepEqual(Object.keys(WORDS.ja).sort(), Object.keys(WORDS.en).sort());
  const doc = readFileSync("docs/strings-ja.md", "utf8");
  for (const [key, ja] of Object.entries(WORDS.ja)) assert.ok(doc.includes(ja.replace(/\|/g, "\\|")), `${key} is not in docs/strings-ja.md; run node scripts/strings-ja.ts`);
});

test("docs/coverage.md is the one data/stats.json makes", () => {
  const stats = JSON.parse(readFileSync("data/stats.json", "utf8")) as { surnames: { kept: number } };
  assert.ok(readFileSync("docs/coverage.md", "utf8").includes(stats.surnames.kept.toLocaleString("en")), "run node scripts/coverage.mjs");
});
