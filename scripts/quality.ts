// Measures how believable the generated people are, on a fixed seeded sample of 500, and writes data/quality.json for docs/coverage.md.
//   node scripts/quality.ts
// 80 people from each era (meiji to reiwa) and 100 with the default years, each with its own seed and today fixed, so the sample never moves.
// For each person: is the given name used near the birth year (a tenth or more of its bearers born within 15 years either side), do the
// bearers' sexes agree with the person's, and are there two or more bearers whose sex is known. The "before" block is kept as written.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import process from "node:process";
import { people } from "../src/full.ts";
import givenCore from "../src/data/given-core.ts";
import givenMore from "../src/data/given-more.ts";
import { FIRST_DECADE } from "../src/data/lists.ts";

const bearers = new Map<string, { m: number; f: number; decades: number[] }>();
for (const line of `${givenCore}\n${givenMore}`.split("\n").filter(Boolean)) {
  const [kanji, reading, m, f, decades] = line.split("|");
  bearers.set(`${kanji}|${reading!.replace(/\./g, "")}`, { m: parseInt(m || "0", 36), f: parseInt(f || "0", 36), decades: (decades ?? "").split(",").map((v) => (v ? parseInt(v, 36) : 0)) });
}

type Count = { people: number; offEra: number; wrongGender: number; thinGender: number };
const groups = ["meiji", "taisho", "showa", "heisei", "reiwa", "default"] as const;
const byGroup: Record<string, Count> = {};
const examples: string[] = [];
for (const group of groups) {
  const c: Count = { people: 0, offEra: 0, wrongGender: 0, thinGender: 0 };
  const sample = people({ count: group === "default" ? 100 : 80, ...(group === "default" ? {} : { era: group }), seed: `measure-${group}`, today: "2026-12-07" });
  for (const p of sample) {
    c.people++;
    const b = bearers.get(`${p.given.kanji}|${p.given.hiragana}`)!;
    const total = b.decades.reduce((x, y) => x + y, 0);
    const near = b.decades.reduce((x, n, i) => (FIRST_DECADE + i * 10 + 9 >= p.birthYear - 15 && FIRST_DECADE + i * 10 <= p.birthYear + 15 ? x + n : x), 0);
    const who = `${p.name.kanji} (${p.gender}, ${p.birthYear})`;
    if (near / total < 0.1) {
      c.offEra++;
      examples.push(`off era: ${who}`);
    }
    if (b.m + b.f < 2) c.thinGender++;
    else if ((p.gender === "male" && b.f > b.m) || (p.gender === "female" && b.m > b.f)) {
      c.wrongGender++;
      examples.push(`wrong gender: ${who}`);
    }
  }
  byGroup[group] = c;
}
// how many different given names 200 Reiwa boys and 200 Reiwa girls get (few names means the same few children over and over)
const variety = (gender: "male" | "female") => new Set(people({ count: 200, era: "reiwa", gender, seed: "v", unique: false, today: "2026-12-07" }).map((p) => p.given.kanji)).size;
const reiwaVariety = { male: variety("male"), female: variety("female") };
const sum = (k: keyof Count) => Object.values(byGroup).reduce((x, c) => x + c[k], 0);
const file = "data/quality.json";
const old = existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>) : {};
const out = {
  ...old,
  sample: "80 from each era with seed measure-<era>, 100 with the default years with seed measure-default; today 2026-12-07",
  measured: { people: sum("people"), offEra: sum("offEra"), wrongGender: sum("wrongGender"), thinGender: sum("thinGender"), reiwaVariety, byGroup },
};
writeFileSync(file, `${JSON.stringify(out, null, 2)}\n`);
console.log(JSON.stringify(out.measured));
if (process.argv.includes("--examples")) console.log(examples.join("\n"));
