// Writes docs/coverage.md from data/stats.json: what the data holds, in measured numbers, and what is known to be missing.
import { readFileSync, writeFileSync } from "node:fs";

const s = JSON.parse(readFileSync("data/stats.json", "utf8"));
const q = JSON.parse(readFileSync("data/quality.json", "utf8"));
const m = q.measured;
const g = (k) => m.byGroup[k];
const pct = (x) => `${(x * 100).toFixed(1)}%`;
const n = (x) => Number(x).toLocaleString("en");
const decades = Object.entries(s.decades).map(([d, c]) => `| ${d}s | ${n(c)} |`).join("\n");
const regions = s.regions.map(([r, c]) => `| ${r} | ${n(c)} |`).join("\n");
const text = `# Coverage

Measured from the data built on ${s.built} (\`data/stats.json\`, written by \`pnpm data\`; this page by \`node scripts/coverage.mjs\`).

## People the counts come from

- ${n(s.people.inWikidataFiles)} Japanese people in Wikidata with a birth date (1868 on) and a name in kana; ${n(s.people.split)} split into family and given name; ${n(s.people.used)} kept (both names well formed).
- Left out: people known by a stage or ring name by their work (sumo, rakugo, kabuki, professional wrestling, haiku, and the shamisen, nihon-buyō and jōruri schools, whose names such as 清元 Kiyomoto are not family names), and ${n(s.people.penNames)} more whose Wikidata entry records a pseudonym equal to their name, or a birth name in Japanese that does not hold their given name (pen and stage names such as 泉 鏡花 Izumi Kyōka, born 泉 鏡太郎).${s.people.artNamesNotCounted ? ` The given names of ${n(s.people.artNamesNotCounted)} painters, calligraphers and potters born before 1912, mostly art names (号 gō, such as 五雲 Goun), are not counted; their family names are.` : ""}${s.famous ? `\n- Famous living people: ${n(s.famous.livingNotable)} of the people are alive and have Wikipedia articles in ${s.famous.threshold} or more languages; ${n(s.famous.core)} of their full names can be made from the main import and ${n(s.famous.more)} more from \`/full\`, and generation draws again whenever it makes one (stored as hashes).` : ""}

## Family names

- ${n(s.surnames.kept)} family names (kanji with reading) carried by at least two people; ${n(s.surnames.all)} seen in all.
- The main import holds the ${n(s.surnames.core)} most common, which cover **${pct(s.surnames.coreShareOfPeople * s.surnames.keptPeople / s.people.used)}** of all ${n(s.people.used)} people counted (${pct(s.surnames.coreShareOfPeople)} of those whose family name is kept); \`/full\` holds all ${n(s.surnames.kept)}, which cover ${pct(s.surnames.keptPeople / s.people.used)} of all the people counted.
- ${n(s.surnames.aligned)} of them have each kanji's share of the reading.

## Given names

- ${n(s.given.kept)} given names (written form with reading) carried by at least two people; ${n(s.given.all)} seen in all; ${n(s.given.readings)} different readings.
- Mostly male: ${n(s.given.male)}; mostly female: ${n(s.given.female)}; the rest borne by both. ${n(s.given.withItemSex)} also have a Wikidata given-name item saying whom the name is for, which settles a tie; a name still even (one man, one woman) is given only when \`gender: "unisex"\` is asked for.
- The main import holds ${n(s.given.core)}: the most common overall and the most common of every decade.
- ${n(s.given.aligned)} of them have each kanji's share of the reading. A name read as a whole (熟字訓 jukujikun such as 明日香 Asuka, 長谷川 Hasegawa, 服部 Hattori) has no split: its furigana goes over the whole name. \`test/splits.test.ts\` holds ${q.after.splitTestCases} names whose split a reader would give.

People counted by the decade they were born in (this is what eras are drawn from):

| Decade | People |
|---|---|
${decades}

## Regions (family names by where people were born)

| Region | People |
|---|---|
${regions}

## Kanji

- ${n(s.kanji.joyo - 4)} jōyō (常用漢字) and ${n(s.kanji.jinmeiyo)} jinmeiyō (人名用漢字) kanji, and the everyday forms 剥, 叱, 填 and 頬 of four jōyō kanji, all in \`/full\` with meaning and strokes; ${n(s.kanji.inNames)} different kanji appear in the names; ${n(s.kanji.withNameReadings)} have the readings real names give them, with counts.
- ${n(s.kanji.variants)} old and variant forms (異体字) with their standard forms.

## The dictionary (\`/jmnedict\`, opt-in)

${s.jmnedict ? `- ${n(s.jmnedict.entries)} family and given name entries of JMnedict (created ${s.jmnedict.created}), under ${n(s.jmnedict.readings)} readings.` : "- Not built."}

## How believable the people are, measured

\`node scripts/quality.ts\` makes ${n(m.people)} people (${q.sample}) and checks each against the data: is the given name used near the birth year (a tenth or more of its bearers born within 15 years either side), and do its bearers' sexes agree with the person's.

| | First version (4b9bc90) | Now |
|---|---|---|
| Given name far from the birth year, all 500 | ${q.before.offEra} | ${m.offEra} |
| the same, leaving out Reiwa | ${q.before.offEraOutsideReiwa} of 420 | ${m.offEra - g("reiwa").offEra} of 420 |
| the same, Reiwa only | ${q.before.offEra - q.before.offEraOutsideReiwa} of 80 | ${g("reiwa").offEra} of 80 |
| Different given names among 200 Reiwa boys, 200 Reiwa girls | ${q.before.reiwaVariety.male}, ${q.before.reiwaVariety.female} | ${m.reiwaVariety.male}, ${m.reiwaVariety.female} |
| Given name whose bearers are mostly the other sex | ${q.before.wrongGender} | ${m.wrongGender} |
| Given name with fewer than two bearers of known sex | ${q.before.thinGender} | ${m.thinGender} |
| Names borne equally by men and women, given to men | ${q.before.evenNamesGivenToMen} names | ${q.after.evenNamesGivenToMen} |
| People with a recorded pen or stage name counted | ${n(q.before.penOrStageNamePeopleCounted)} | ${q.after.penOrStageNamePeopleCounted} |
| Known splits wrong (\`test/splits.test.ts\`) | ${q.before.splitTestWrong} of ${q.before.splitTestCases} | ${q.after.splitTestWrong} of ${q.after.splitTestCases} |

By era, now: Meiji ${g("meiji").offEra}, Taishō ${g("taisho").offEra}, Shōwa ${g("showa").offEra}, Heisei ${g("heisei").offEra}, Reiwa ${g("reiwa").offEra} of 80, and ${g("default").offEra} of 100 with the default years. A name belongs to a decade only when two or more of its bearers were born within ten years either side and, weighed against how many people of the data were born then, 15% or more of its use falls there; a single stray bearer (a 貞雄 Sadao born in 2000, a 洋子 Yōko in the 1900s) no longer counts. Reiwa is the exception: the first version drew Reiwa children from the few dozen notable people born after 2010, so they were "in era" but the same handful of names again and again; now they draw from the 2000s and later, favouring the names most used then (太陽 Taiyō, 唯翔 Yuito, 咲良 Sakura, 莉子 Riko), and are varied, but many of their names' bearers were born before 2005, which the strict 15-year test counts as off (below).${q.review ? `\n\n${q.review}` : ""}

## Known to be missing

- **Given names after 2010.** Few notable people were born after 2005 (${n(s.decades["2010"])} in the 2010s, ${n(s.decades["2020"])} in the 2020s), so \`era: "reiwa"\`, \`decade: 2010\` and \`decade: 2020\` take their given names from the nearest decades that hold at least 2,000 people, in practice the 2000s and the 1990s; the birth dates stay in the years asked for. \`widen: false\` turns this off and uses only names with bearers born in the years asked for (few, and an error when there are none). **No source of recent given names that is free to reuse was found** (searched 2026-12-07): the yearly rankings (Meiji Yasuda, Benesse たまひよ, Baby Calendar) forbid copying, and so do the datasets built from them (the 2020 BMC Research Notes data of 2004 to 2018, the namae-bc corpus); the government publishes births by number, not by name; the city that publishes a few top names (Funabashi) keeps all rights. Wikidata's given-name items (CC0) give names, readings and sex but no years. Asking a ranking's owner for permission is the way to fix it (\`docs/provenance.md\`).
- **Women's names.** Notable people are mostly men, more so before 1950, so there are fewer female names than male; every name is still a real one.
- **Rare family names.** A family name carried by fewer than two notable people is not in the generator; JMnedict (\`/jmnedict\`) has about 140,000 family-name spellings for look-ups.
- **Name readings (nanori) of a kanji that no counted name uses.** Unihan's readings are used for checking furigana; KANJIDIC2's nanori are not used (share-alike).
- **Meanings** are Unihan's short English glosses, not etymologies, and are in English in both languages.
`;
writeFileSync("docs/coverage.md", text);
console.log("docs/coverage.md written");
