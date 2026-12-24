import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "vitest";
import { checkReading, compareReadings, createRandom, sameName, DATASET_VERSION, ERAS, fakerPerson, family, formatName, people, person, personStream, ruby, splitName, surname, toHiragana, toKatakana, toRomaji, waysToWrite } from "../src/index.ts";
import * as full from "../src/full.ts";
import { nameHash, unpackHashes, writtenKey } from "../src/entries.ts";
import { createNanori } from "../src/nanori.ts";
import { famousKey } from "../src/famous-variants.ts";
import famousCore from "../src/data/famous-core.ts";
import famousMore from "../src/data/famous-more.ts";
import givenCore from "../src/data/given-core.ts";
import givenMore from "../src/data/given-more.ts";
import surnamesCore from "../src/data/surnames-core.ts";
import surnamesMore from "../src/data/surnames-more.ts";

const today = "2026-12-07";

test("birth years must be whole, possible and before today; today must be a real day", () => {
  assert.throws(() => person({ seed: "x", today, born: { from: 2000.5, to: 2000.5 } }), RangeError);
  assert.throws(() => person({ seed: "x", today, born: { from: 2030, to: 2039 } }), RangeError);
  assert.throws(() => person({ seed: "x", today, decade: 2030 }), RangeError);
  assert.throws(() => person({ seed: "x", today: "2026-02-30" }), RangeError);
  assert.throws(() => person({ seed: "x", today: "2026-2-3" }), RangeError);
  const p = person({ seed: "x", today, born: { from: 2026, to: 2030 } });
  assert.ok(p.birthDate >= "2026-01-01" && p.birthDate <= today, p.birthDate);
});

test("eras run from their first day to their last, and Reiwa through today", () => {
  const within = (era: keyof typeof ERAS, date: string) => date >= ERAS[era].from && date <= (ERAS[era].to ?? today);
  for (const era of Object.keys(ERAS) as Array<keyof typeof ERAS>)
    for (const gender of ["male", "female", "unisex"] as const)
      for (let i = 0; i < 20; i++) {
        const p = full.person({ era, gender, seed: `${era}-${gender}-${i}`, today });
        assert.ok(within(era, p.birthDate), `${era} ${p.birthDate}`);
      }
  const strict = full.person({ era: "reiwa", gender: "female", seed: "x", today, widen: false });
  assert.ok(strict.birthDate >= "2019-05-01", strict.birthDate);
  assert.ok(family({ era: "reiwa", seed: "f", today, children: 4 }).children.every((c) => c.birthDate >= "2019-05-01" && c.birthDate <= today));
});

test("a Date is read as the day it is in Japan, the same in every time zone", () => {
  const code = `import("${new URL("../src/index.ts", import.meta.url).pathname}").then((m) => console.log(m.person({ seed: "x", today: new Date("2026-09-28T01:00:00Z") }).age))`;
  const ages = ["UTC", "America/Los_Angeles", "Asia/Tokyo"].map((tz) => execFileSync(process.execPath, ["-e", code], { env: { ...process.env, TZ: tz } }).toString().trim());
  assert.equal(new Set(ages).size, 1, ages.join(" "));
  assert.deepEqual(person({ seed: "x", today: new Date("2026-12-06T16:00:00Z") }), person({ seed: "x", today: "2026-12-07" }));
});

test("a stream keeps its own seed; options are checked before any cache", () => {
  const next = personStream({ seed: "x", today });
  assert.throws(() => next({ seed: "y" } as never), RangeError);
  // @ts-expect-error a string length, as plain JavaScript may pass
  assert.throws(() => surname({ length: "2" }), RangeError);
  surname({ length: 2 });
  // @ts-expect-error the same after a good call has filled the cache
  assert.throws(() => surname({ length: "2" }), RangeError);
});

test("people: exact gender quotas, and uniqueness by written name on request", () => {
  for (const seed of [1, 2, 3, "q"]) assert.equal(people({ count: 10, seed, today }).filter((p) => p.gender === "female").length, 5);
  assert.equal(people({ count: 9, seed: 2, today, femaleShare: 1 / 3 }).filter((p) => p.gender === "female").length, 3);
  const written = people({ count: 10000, seed: "pack", today, unique: "written" });
  assert.equal(new Set(written.map((p) => p.name.kanji)).size, 10000);
});

test("Hepburn and passport: long marks, particles and boundaries", () => {
  assert.deepEqual([toRomaji("サリー"), toRomaji("サリー", "passport"), toRomaji("サリー", "ascii")], ["sarī", "SARI", "sari"]);
  assert.equal(toRomaji("せのお", "passport"), "SENOO");
  assert.equal(toRomaji("せのお"), "senoo");
  assert.equal(toRomaji(["まつ", "うら"], "passport"), "MATSUURA");
  assert.deepEqual(["なんば", "ほんま", "さんぺい"].map((k) => toRomaji(k)), ["nanba", "honma", "sanpei"]);
  assert.deepEqual(["なんば", "ほんま", "さんぺい"].map((k) => toRomaji(k, "passport")), ["NAMBA", "HOMMA", "SAMPEI"]);
  assert.deepEqual([toRomaji("おおの"), toRomaji("とおる"), toRomaji("にいがた")], ["ōno", "tōru", "niigata"]);
  assert.equal(full.readingsOf("瀬尾", { kind: "family" }).find((s) => s.hiragana === "せのお")?.romaji, "Senoo");
});

test("kana: repeat marks, half width and separate voicing marks", () => {
  assert.equal(toHiragana("スヾキ"), "すゞき");
  assert.equal(toKatakana("すゞき"), "スヾキ");
  assert.equal(toRomaji("すゞき"), "suzuki");
  assert.equal(waysToWrite("ｻﾄｳ").length, waysToWrite("サトウ").length);
  assert.ok(waysToWrite("ｻﾄｳ").length > 0);
  assert.equal(compareReadings("ガ", "ガ"), 0);
  assert.equal(compareReadings("が", "か゛"), 0);
});

test("splitName never asserts a reading that does not fit, and abstains on text that is not Japanese", () => {
  const r = splitName("山田太郎", "やまだ じろう");
  assert.equal(r?.reading, "mismatch");
  assert.equal(r?.givenReading, undefined);
  assert.ok(r!.confidence < 1);
  const ok = splitName("山田太郎", "やまだたろう");
  assert.deepEqual([ok?.familyReading, ok?.givenReading, ok?.reading, ok?.confidence], ["やまだ", "たろう", "known", 1]);
  assert.equal(splitName("abcd"), null);
  assert.equal(splitName("John Smith"), null);
  assert.equal(splitName("山田太郎", "yamada"), null);
});

test("checkReading rejects what is not kana, and ruby escapes its separator", () => {
  assert.equal(checkReading("123", "123").verdict, "invalid");
  assert.equal(checkReading("山田", "yamada").verdict, "invalid");
  assert.equal(checkReading("山田", "ﾔﾏﾀﾞ").verdict, "known");
  const html = ruby(person({ seed: "x", today }), { separator: "<b>x</b>" });
  assert.ok(html.includes("&lt;b&gt;x&lt;/b&gt;") && !html.includes("<b>"));
});

test("passport order is family first, as on the passport", () => {
  const p = person({ seed: "x", today });
  assert.equal(formatName(p, { script: "passport" }), p.name.passport);
  assert.equal(formatName(p, { script: "romaji" }), `${p.given.romaji} ${p.family.romaji}`);
});

test("unisex children in a family get unisex names", () => {
  const f = full.family({ seed: "u", today, gender: "unisex", children: 4 });
  for (const c of f.children) assert.equal(c.given.gender, "unisex");
});

test("no full name is written like a famous living person's, unless asked; exclude adds names", () => {
  const kimura = { era: "heisei", gender: "male", seed: "probe-heisei-male-527", today } as const;
  assert.notEqual(full.person(kimura).name.kanji, "木村 拓哉");
  assert.equal(full.person({ ...kimura, avoidFamous: false }).name.kanji, "木村 拓哉");
  const oshima = { era: "showa", gender: "female", seed: "oshima-72638", today } as const;
  assert.notEqual(person(oshima).name.kanji, "大島 優子");
  assert.equal(person({ ...oshima, avoidFamous: false }).name.kanji, "大島 優子");
  const first = person({ seed: "x", today }).name.kanji;
  assert.notEqual(people({ count: 3, seed: "x", today, exclude: [first.replace(" ", "")] })[0]!.name.kanji, first);
  assert.ok(people({ count: 2000, seed: "screen", today }).every((p) => !["木村 拓哉", "大島 優子"].includes(p.name.kanji)));
});


test("fixture recipes pin the build's data and calendar day", () => {
  const saved = JSON.stringify({ count: 3, seed: "fixtures", today, datasetVersion: DATASET_VERSION });
  const recipe = JSON.parse(saved) as Parameters<typeof people>[0];
  const manifest = JSON.parse(readFileSync("data/stats.json", "utf8")) as { datasetVersion: string };
  assert.match(DATASET_VERSION, /^[a-f0-9]{16}$/);
  assert.equal(manifest.datasetVersion, DATASET_VERSION);
  assert.equal(full.DATASET_VERSION, DATASET_VERSION);
  assert.deepEqual(people(recipe), people({ count: 3, seed: "fixtures", today }));
  assert.ok(people(recipe).every((p) => p.birthDate <= today));
  assert.throws(() => people({ ...recipe, datasetVersion: "0000000000000000" }), /datasetVersion/);
  assert.throws(() => full.fakerPerson({ ...recipe, datasetVersion: "0000000000000000" }), /datasetVersion/);
});

test("faker and streams consume an injected seeded random sequence", () => {
  const builtIn = fakerPerson({ seed: "external", today });
  const injected = fakerPerson({ random: createRandom("external"), today });
  assert.equal(injected.lastName(), builtIn.lastName());
  assert.equal(injected.firstName("female"), builtIn.firstName("female"));
  assert.equal(injected.fullName({ sex: "male" }), builtIn.fullName({ sex: "male" }));
  assert.deepEqual(injected.person(), builtIn.person());

  const random = createRandom("full");
  const a = full.personStream({ random, today });
  const b = full.personStream({ seed: "full", today });
  assert.deepEqual(a(), b());
  assert.deepEqual(a(), b());
  assert.throws(() => a({ random } as never), /stream/);
  assert.throws(() => fakerPerson({ seed: 1, random, today }), /without seed/);
  for (const value of [1, -0.1, NaN, Infinity]) {
    assert.throws(() => fakerPerson({ random: () => value, today }).person(), /must return/);
  }
});

test("what a seed gives does not depend on the calls made before it", () => {
  const options = { born: { from: 1860, to: 1879 }, widen: false, seed: 5, count: 20, today } as const;
  const first = full.givenNames(options).map((g) => g.kanji);
  const code = `import("${new URL("../src/full.ts", import.meta.url).pathname}").then((m) => { m.givenNames({ born: { from: 1869, to: 1869 }, seed: 1, today: "${today}" }); console.log(m.givenNames(${JSON.stringify(options)}).map((g) => g.kanji).join()); })`;
  assert.equal(execFileSync(process.execPath, ["-e", code]).toString().trim(), first.join());
});

test("famous names are kept from being drawn whichever old form or stage label they were recorded with", () => {
  const hashes = unpackHashes([famousCore, famousMore], new Set());
  for (const name of ["松嶋菜々子", "中嶋悟", "渡邉晋", "佐々木健介", "武藤敬司", "清水愛"]) assert.ok(hashes.has(nameHash(famousKey(writtenKey(name)))), name);
});

test("an old form is split as the standard form is", () => {
  const data = [surnamesCore, surnamesMore, givenCore, givenMore].join("\n");
  for (const line of ["渡邊|わた.なべ|", "田邊|た.なべ|", "眞樹|まさ.き|", "真樹|まさ.き|", "真崎|ま.さき|"]) assert.ok(data.includes(`\n${line}`), line);
  assert.ok(sameName("冨田", "富田"));
});

test("a famous name is not drawn in a variant spelling either", () => {
  // one family name and one given name, and the hash of 佐々木竜 as the only famous one
  const letters = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_";
  let hash = nameHash("佐佐木竜");
  let packed = letters[hash & 31]!;
  for (hash >>>= 5; hash; hash >>>= 5) packed = letters[32 + (hash & 31)]! + packed;
  const one = createNanori(() => ({ surnames: ["佐々木|ささき|5||"], given: ["龍|りゅう|5|0|0,0,0,0,0,0,0,0,0,0,0,0,5|"], kanji: [], famous: [packed] }));
  assert.throws(() => one.person({ seed: 1, today }), /famous/);
  assert.equal(one.person({ seed: 1, today, avoidFamous: false }).name.kanji, "佐々木 龍");
});
