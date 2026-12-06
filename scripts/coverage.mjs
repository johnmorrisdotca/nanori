// Writes docs/coverage.md from data/stats.json: what the data holds, in measured numbers, and what is known to be missing.
import { readFileSync, writeFileSync } from "node:fs";

const s = JSON.parse(readFileSync("data/stats.json", "utf8"));
const pct = (x) => `${(x * 100).toFixed(1)}%`;
const n = (x) => Number(x).toLocaleString("en");
const decades = Object.entries(s.decades).map(([d, c]) => `| ${d}s | ${n(c)} |`).join("\n");
const regions = s.regions.map(([r, c]) => `| ${r} | ${n(c)} |`).join("\n");
const text = `# Coverage

Measured from the data built on ${s.built} (\`data/stats.json\`, written by \`pnpm data\`; this page by \`node scripts/coverage.mjs\`).

## People the counts come from

- ${n(s.people.inWikidataFiles)} Japanese people in Wikidata with a birth date (1868 on) and a name in kana; ${n(s.people.split)} split into family and given name; ${n(s.people.used)} kept (both names well formed).

## Family names

- ${n(s.surnames.kept)} family names (kanji with reading) carried by at least two people; ${n(s.surnames.all)} seen in all.
- The main import holds the ${n(s.surnames.core)} most common, which cover **${pct(s.surnames.coreShareOfPeople)}** of the people counted; \`/full\` holds all ${n(s.surnames.kept)}, which cover ${pct(s.surnames.keptPeople / s.people.used)}.
- ${n(s.surnames.aligned)} of them have each kanji's share of the reading.

## Given names

- ${n(s.given.kept)} given names (written form with reading) carried by at least two people; ${n(s.given.all)} seen in all; ${n(s.given.readings)} different readings.
- Mostly male: ${n(s.given.male)}; mostly female: ${n(s.given.female)}; the rest borne by both.
- The main import holds ${n(s.given.core)}: the most common overall and the most common of every decade.
- ${n(s.given.aligned)} of them have each kanji's share of the reading.

People counted by the decade they were born in (this is what eras are drawn from):

| Decade | People |
|---|---|
${decades}

## Regions (family names by where people were born)

| Region | People |
|---|---|
${regions}

## Kanji

- ${n(s.kanji.joyo)} jōyō (常用漢字) and ${n(s.kanji.jinmeiyo)} jinmeiyō (人名用漢字) kanji, all in \`/full\` with meaning and strokes; ${n(s.kanji.inNames)} different kanji appear in the names; ${n(s.kanji.withNameReadings)} have the readings real names give them, with counts.
- ${n(s.kanji.variants)} old and variant forms (異体字) with their standard forms.

## The dictionary (\`/jmnedict\`, opt-in)

${s.jmnedict ? `- ${n(s.jmnedict.entries)} family and given name entries of JMnedict (created ${s.jmnedict.created}), under ${n(s.jmnedict.readings)} readings.` : "- Not built."}

## Known to be missing

- **Given names after 2010.** Few notable people were born after 2005, so the 2010s and 2020s have few names; \`era: "reiwa"\` and \`decade: 2020\` take names from the nearest decades with data (the birth dates stay in the years asked for). The yearly rankings that would fix this (Meiji Yasuda, Benesse) need their owners' permission (\`docs/provenance.md\`).
- **Women's names.** Notable people are mostly men, more so before 1950, so there are fewer female names than male; every name is still a real one.
- **Rare family names.** A family name carried by fewer than two notable people is not in the generator; JMnedict (\`/jmnedict\`) has about 140,000 family-name spellings for look-ups.
- **Name readings (nanori) of a kanji that no counted name uses.** Unihan's readings are used for checking furigana; KANJIDIC2's nanori are not used (share-alike).
- **Meanings** are Unihan's short English glosses, not etymologies, and are in English in both languages.
`;
writeFileSync("docs/coverage.md", text);
console.log("docs/coverage.md written");
