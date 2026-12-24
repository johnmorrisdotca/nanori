// What a seed gives is kept by people in their fixtures, so it must not change unnoticed. A data refresh changes these on purpose.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "vitest";
import * as core from "../src/index.ts";
import * as full from "../src/full.ts";

const today = "2026-12-07";
const digest = (api: typeof core) => {
  const lines: string[] = [];
  const base = { today, avoidFamous: false } as const;
  for (const options of [{}, { gender: "female", era: "showa" }, { gender: "unisex", rarity: "mixed" }, { rarity: "rare", region: "kansai" }, { era: "reiwa" }, { era: "meiji" }, { themes: ["sea", "sky"] }, { length: 1 }] satisfies core.PeopleOptions[])
    for (const p of api.people({ ...base, ...options, count: 200, seed: "recorded" })) lines.push(`${p.name.kanji}|${p.name.hiragana}|${p.name.passport}|${p.birthDate}`);
  for (let seed = 0; seed < 100; seed++) lines.push(...api.family({ ...base, seed }).children.map((p) => p.name.kanji), api.surname({ seed }).kanji, api.givenName({ seed, today }).kanji);
  return createHash("sha256").update(lines.join("\n")).digest("hex").slice(0, 16);
};

test("seeds give the recorded names", () => {
  assert.deepEqual([digest(core), digest(full as unknown as typeof core)], ["3fabd87957cc3b1d", "3639fe7f393b36ea"]);
});
