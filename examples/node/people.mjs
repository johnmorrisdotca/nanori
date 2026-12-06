import { people } from "@johnmorrisdotca/nanori";

for (const one of people({ count: 3, seed: "demo", today: "2026-12-07" })) console.log(one.name.kanji, one.name.romaji);
