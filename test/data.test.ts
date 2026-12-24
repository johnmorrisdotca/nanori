// The data: real names only, no repeats, valid kana, kanji on the lists or marked, and the counts behaving like a population.
import assert from "node:assert/strict";
import { test } from "vitest";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { refused } from "../scripts/cut-short.ts";
import givenCore from "../src/data/given-core.ts";
import givenMore from "../src/data/given-more.ts";
import surnamesCore from "../src/data/surnames-core.ts";
import surnamesMore from "../src/data/surnames-more.ts";
import { JINMEIYO, JOYO } from "../src/data/lists.ts";
import { kanjiList, stats } from "../src/full.ts";

const lines = (text: string) => text.split("\n").filter(Boolean).map((l) => l.split("|"));
const surnames = [...lines(surnamesCore), ...lines(surnamesMore)];
const given = [...lines(givenCore), ...lines(givenMore)];

test("no name appears twice with the same reading", () => {
  for (const [label, rows] of [["family", surnames], ["given", given]] as const) {
    const seen = new Set<string>();
    for (const [kanji, reading] of rows) {
      const key = `${kanji}|${reading!.replace(/\./g, "")}`;
      assert.ok(!seen.has(key), `${label} ${key} twice`);
      seen.add(key);
    }
  }
});

test("every reading is hiragana, and its pieces match the characters", () => {
  for (const [kanji, reading] of [...surnames, ...given]) {
    assert.match(reading!.replace(/\./g, ""), /^[ぁ-ゖー]+$/u, `${kanji} ${reading}`);
    if (reading!.includes(".")) assert.equal(reading!.split(".").length, [...kanji!].length, `${kanji} ${reading}`);
  }
});

test("every name is carried by at least two people in the source", () => {
  for (const [kanji, , count] of surnames) assert.ok(parseInt(count!, 36) >= 2, kanji);
  for (const [kanji, , , , decades] of given) assert.ok(decades!.split(",").reduce((n, v) => n + (v ? parseInt(v, 36) : 0), 0) >= 2, kanji);
});

test("the most common family names lead, as in Japan", () => {
  const top = surnames.slice(0, 15).map((r) => r[0]);
  for (const name of ["佐藤", "鈴木", "高橋", "田中", "渡辺", "伊藤"]) assert.ok(top.includes(name), `${name} not in the top 15: ${top.join(" ")}`);
});

test("given-name kanji are on the jōyō or jinmeiyō lists, or marked as not (older names may hold old forms)", () => {
  let outside = 0;
  let chars = 0;
  for (const [kanji] of given)
    for (const ch of kanji!) {
      if (!/[一-鿿]/.test(ch)) continue;
      chars++;
      const list = kanjiList(ch);
      assert.equal(list, JOYO.includes(ch) ? "joyo" : JINMEIYO.includes(ch) ? "jinmeiyo" : "other");
      if (list === "other") outside++;
    }
  assert.ok(outside / chars < 0.03, `${outside} of ${chars} kanji in given names are on neither list`);
});

test("the official lists are complete: 2,136 jōyō and the jinmeiyō", () => {
  assert.ok([...JOYO].length >= 2136, `${[...JOYO].length} jōyō`);
  assert.ok([...JINMEIYO].length >= 860, `${[...JINMEIYO].length} jinmeiyō`);
  const s = stats();
  assert.ok(s.familyNames > 4000 && s.givenNames > 5000, JSON.stringify(s));
});

test("a cut table is refused, all but the one list kept that way", () => {
  assert.equal(refused(Buffer.from("?p\njava.util.concurrent.TimeoutException\n")), true);
  assert.equal(refused(Buffer.from("?p\n")), false);
});

test("the build stops at a source that ends in an error", () => {
  const sources = mkdtempSync(join(tmpdir(), "nanori-cut-"));
  writeFileSync(join(sources, "wikidata-people-1900-1901.tsv"), "?p\njava.util.concurrent.TimeoutException\n");
  const run = spawnSync(process.execPath, ["scripts/build-data.mjs"], { env: { ...process.env, NANORI_SOURCES: sources }, encoding: "utf8" });
  rmSync(sources, { recursive: true, force: true });
  assert.notEqual(run.status, 0);
  assert.match(run.stderr, /stops short/);
});
