// Development-only comparison. Install seimei as described in the names-in-forms guide.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { people, splitNameCandidates as splitFull } from "../src/full.ts";
import { DATASET_VERSION, splitNameCandidates } from "../src/index.ts";

const require = createRequire(new URL("../.cache/seimei/package.json", import.meta.url));
const { divide } = require("seimei") as {
  divide(text: string): { lastName: string; firstName: string } | null;
};
const { version } = JSON.parse(readFileSync(new URL("../.cache/seimei/node_modules/seimei/package.json", import.meta.url), "utf8")) as { version: string };

const today = "2026-12-07";
const rows = (["common", "rare"] as const).flatMap((rarity) =>
  people({ count: 120, rarity, seed: `split-benchmark-${rarity}`, today }).map(({ family, given }) => ({
    text: family.kanji + given.kanji,
    reading: family.hiragana + given.hiragana,
    family: family.kanji,
    given: given.kanji,
    rarity,
  })),
);

function measure(split: (row: (typeof rows)[number]) => { family: string; given: string } | null) {
  // Warm each library once before measuring. Times include all per-name processing.
  split(rows[0]!);
  const of = (rarity: "common" | "rare") => {
    let correct = 0;
    let wrong = 0;
    let abstained = 0;
    const start = performance.now();
    for (const row of rows.filter((row) => row.rarity === rarity)) {
      const result = split(row);
      if (!result) abstained++;
      else if (result.family === row.family && result.given === row.given) correct++;
      else wrong++;
    }
    return { correct, wrong, abstained, milliseconds: Number((performance.now() - start).toFixed(2)) };
  };
  return { common: of("common"), rare: of("rare") };
}

console.log(`Dataset ${DATASET_VERSION}, date ${today}, 120 common and 120 rare pairs generated with /full`);
const measures = {
  "Nanori": measure(({ text }) => splitNameCandidates(text).best),
  "Nanori with kana": measure(({ text, reading }) => splitNameCandidates(text, reading).best),
  "Nanori /full": measure(({ text }) => splitFull(text).best),
  [`seimei ${version}`]: measure(({ text }) => {
    const split = divide(text);
    return split?.lastName && split.firstName ? { family: split.lastName, given: split.firstName } : null;
  }),
};
const report = Object.entries(measures).flatMap(([name, groups]) =>
  Object.entries(groups).map(([group, result]) => [`${name} / ${group}`, result]),
);
console.table(Object.fromEntries(report));
