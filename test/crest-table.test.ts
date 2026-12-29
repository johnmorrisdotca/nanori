// The demo's table from a family name to its crests: small, made from the installed Kamon Crests, and matched on the kanji and the reading.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "vitest";
import { crestAddress, crestSvg, crestsFor } from "../demo/crests.ts";
import { embedCode } from "../demo/embed-code.ts";
import { crestTable, installedVersion } from "../scripts/crest-table.ts";
import { surnames } from "../src/full.ts";

const root = "node_modules/@johnmorrisdotca/kamon-crests";
const table = crestTable(installedVersion());

test("the table is small, and every crest in it is a crest the package has", () => {
  assert.ok(JSON.stringify(table).length < 16_000, "the table is the page's, not the manifest's 900 KB");
  assert.ok(Object.keys(table.crests).length >= 40);
  for (const readings of Object.values(table.crests)) for (const ids of Object.values(readings)) for (const id of ids) assert.ok(existsSync(`${root}/dist/crests/${id}.js`), id);
});

test("a name matches on its kanji and its reading, a house without a reading on the kanji alone", () => {
  const fake = crestTable("0.0.0", [
    { id: "a", no: 7, families: [{ ja: "前田", reading: "まえだ" }] },
    { id: "b", no: 42, families: [{ ja: "前田" }, { ja: "前田" }] },
    { id: "c", no: 117, families: [{ ja: "前田", reading: "まえだ" }, { ja: "皇室", reading: "こうしつ" }] },
  ]);
  assert.deepEqual(crestsFor(fake, "前田", "まえだ"), ["a", "c", "b"]);
  assert.deepEqual(crestsFor(fake, "前田", "ぜんでん"), ["b"]);
  assert.deepEqual(crestsFor(fake, "田中", "たなか"), []);
  assert.equal(crestAddress(fake, "c"), "https://hyakumon.com/mon/117/c");
  assert.equal(crestAddress(fake, "b"), "https://hyakumon.com/mon/42/b");
});

test("the names the generator makes find crests, and only for their own reading", () => {
  const found = surnames({ count: 3000, seed: "x", rarity: "mixed" }).filter((n) => crestsFor(table, n.kanji, n.hiragana).length > 0);
  assert.ok(found.length >= 10, `${found.length} family names have a crest`);
  assert.ok(crestsFor(table, "前田", "まえだ").length >= 2);
  assert.deepEqual(crestsFor(table, "前田", "ぜんでん"), []);
});

test("a crest that did not load is asked for again", async () => {
  const table = { version: "0.0.0", crests: {}, numbers: {} };
  const first = crestSvg(table, "no-such-crest");
  assert.equal(await first, null);
  assert.notEqual(crestSvg(table, "no-such-crest"), first);
});

test("the copied code cannot be closed early by what a seed says", () => {
  const code = embedCode("html", { kind: "people", count: 3, era: "any", gender: "any", seed: "</script><b>" }, "1.0.0") ?? "";
  assert.equal(code.split("</script>").length, 2);
});
