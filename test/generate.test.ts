import assert from "node:assert/strict";
import { test } from "node:test";
import { family, givenName, givenNames, people, person, personStream, surname, surnames } from "../src/index.ts";
import * as full from "../src/full.ts";

const today = "2026-12-06";

test("a seed gives the same people every time", () => {
  assert.deepEqual(people({ count: 50, seed: "same", today }), people({ count: 50, seed: "same", today }));
  assert.deepEqual(person({ seed: 7, today }), person({ seed: "7", today }));
  assert.notDeepEqual(people({ count: 5, seed: "a", today }), people({ count: 5, seed: "b", today }));
  const a = personStream({ seed: "s", today });
  const b = personStream({ seed: "s", today });
  for (let i = 0; i < 5; i++) assert.deepEqual(a(), b());
});

test("person() works with nothing given", () => {
  const p = person();
  assert.ok(p.family.kanji && p.given.kanji && p.name.romaji.includes(" ") && p.age >= 0);
});

test("weighting: the top family names come up most, like a real class list", () => {
  const counts = new Map<string, number>();
  for (const s of surnames({ count: 1, seed: "x" })) counts.set(s.kanji, 0);
  for (const p of people({ count: 20000, seed: "weights", unique: false, today })) counts.set(p.family.kanji, (counts.get(p.family.kanji) ?? 0) + 1);
  const ranked = [...counts].sort((x, y) => y[1] - x[1]).map(([k]) => k);
  for (const name of ["佐藤", "鈴木", "高橋", "田中"]) assert.ok(ranked.indexOf(name) < 15, `${name} at ${ranked.indexOf(name)}`);
  const rare = people({ count: 2000, seed: "rare", rarity: "rare", today }).filter((p) => ["佐藤", "鈴木", "高橋", "田中"].includes(p.family.kanji));
  assert.equal(rare.length, 0, "rare never picks the commonest names");
});

test("people are unique by default and the genders balanced", () => {
  const list = people({ count: 3000, seed: "u", today });
  assert.equal(new Set(list.map((p) => p.name.kanji + p.name.hiragana)).size, 3000);
  const women = list.filter((p) => p.gender === "female").length;
  assert.ok(Math.abs(women - 1500) <= 1, `${women} women`);
  assert.ok(people({ count: 100, seed: "w", femaleShare: 0.8, today }).filter((p) => p.gender === "female").length === 80);
});

test("gender and era are kept", () => {
  for (const p of people({ count: 200, seed: "g", gender: "female", today })) assert.equal(p.gender, "female");
  for (const p of people({ count: 200, seed: "e", era: "taisho", today })) assert.ok(p.birthYear >= 1912 && p.birthYear <= 1926, String(p.birthYear));
  for (const p of people({ count: 100, seed: "d", decade: 1970, today })) assert.ok(p.birthYear >= 1970 && p.birthYear <= 1979);
  for (const g of givenNames({ count: 50, gender: "male", seed: 1 })) assert.notEqual(g.gender, "female");
});

test("birth date and age agree with today", () => {
  for (const p of people({ count: 500, seed: "age", today })) {
    const [y, m, d] = p.birthDate.split("-").map(Number) as [number, number, number];
    const age = 2026 - y - (12 < m || (12 === m && 6 < d) ? 1 : 0);
    assert.equal(p.age, age, p.birthDate);
    assert.equal(p.birthYear, y);
  }
});

test("a family shares one family name and never repeats a given name", () => {
  const f = family({ seed: "fam", children: 4, today });
  assert.equal(f.children.length, 4);
  for (const m of [...f.parents, ...f.children]) assert.equal(m.family.kanji, f.family.kanji);
  const names = [...f.parents, ...f.children].map((m) => m.given.kanji);
  assert.equal(new Set(names).size, names.length);
  const youngestParent = Math.max(...f.parents.map((p) => p.birthYear));
  for (const c of f.children) assert.ok(c.birthYear - youngestParent >= 18, `${c.birthYear} vs ${youngestParent}`);
});

test("options are checked with clear errors", () => {
  assert.throws(() => person({ gender: "robot" as never }), /gender must be/);
  assert.throws(() => person({ era: "edo" as never }), /unknown era/);
  assert.throws(() => people({ count: -1 }), /count must be/);
  assert.throws(() => surname({ region: "mars" as never }), /unknown region/);
  assert.throws(() => givenName({ themes: ["dragons" as never] }), /unknown theme/);
});

test("themes and length filter", () => {
  for (const g of givenNames({ count: 20, themes: ["sea"], seed: 2 })) assert.ok(g.themes.includes("sea"));
  for (const s of surnames({ count: 20, length: 1, seed: 3 })) assert.equal([...s.kanji].length, 1);
});

test("ten thousand people in well under a second", () => {
  const t = performance.now();
  people({ count: 10000, seed: "fast", today });
  assert.ok(performance.now() - t < 1000);
});

test("a name borne equally by men and women, with nothing to settle it, is given to neither men nor women", () => {
  const men = new Set(full.givenNames({ count: 3000, gender: "male", seed: "even" }).map((g) => g.kanji));
  assert.ok(!men.has("うい"));
});

test("widen: false keeps the given names to bearers born in the years asked for", () => {
  const wide = full.people({ count: 50, era: "reiwa", seed: "w", today: "2026-12-07" });
  assert.equal(wide.length, 50);
  assert.ok(wide.every((p) => p.birthYear >= 2019));
  const narrow = full.people({ count: 20, era: "reiwa", seed: "w", widen: false, unique: false, today: "2026-12-07" });
  assert.ok(narrow.every((p) => p.given.count > 0));
  assert.throws(() => full.people({ count: 1, decade: 2020, gender: "unisex", seed: "w", widen: false, themes: ["numbers"] }), RangeError);
});
