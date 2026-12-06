# Handover: nanori

Where the first version stands, for whoever picks it up next.

## Waiting on the owner

- **The name and the first publish.** The package is `@johnmorrisdotca/nanori`. Nothing is on GitHub or npm yet. `pnpm rename <new-name>` changes the name everywhere if a different one is wanted.
- **JMnedict (CC BY-SA 4.0)** is only in the opt-in `/jmnedict` entry, so the main import and `/full` stay MIT, CC0 and Unicode-licensed. The package's licence expression says all four. Keep that split, or drop `/jmnedict`.
- **Given names after 2010** are thin in Wikidata. The yearly rankings (Meiji Yasuda, Benesse) forbid copying in their terms, so they are not used. Asking their owners for permission is the owner's call.
- **One Japanese label to check with a native reader:** the demo tab 「難しい名前」 (muzukashii namae, "hard names").

## Done

- **Data** (built 2026-12-06 from 104 raw files in `~/Projects/backups/nanori/2026-12-06-sources`): 153,318 Japanese people from Wikidata (CC0), stage names (rikishi, rakugo, kabuki, wrestlers, haiku poets) left out. **9,310 family names** and **14,739 given names**, each carried by at least two people, with 10,404 readings. The main import holds 2,000 family names (81.1% of people) and 3,024 given names; `/full` holds them all (93.6%). Regions from 9 areas of birth. Kanji: 2,140 jōyō, 864 jinmeiyō, 3,190 in the table. `/jmnedict`: 333,047 JMnedict entries, 102,300 readings.
- **API**: `person`, `people` (10,000 in about 40 ms), `personStream`, `family`, names alone, `waysToWrite`, `readingsOf`, `search`, `kanjiInfo`, `splitName`, `checkReading`, `checkGivenName`, `edgeCases`, `formatName`, `ruby`, `toCSV`, `toJSON`, `toSQL`, kana and romaji converters, `fakerPerson`, and the whole `nihon-name-generator` API. A CLI (`nanori`).
- **Sizes** (bundled, minified, gzip): main import 306 KB (124 KB); `/full` 1.2 MB (393 KB); `/jmnedict` 4.0 MB (1.5 MB); `toRomaji` alone 4 KB (2 KB). Budgets in `scripts/check-bytes.ts`. The packed package is 1.95 MB (5.6 MB unpacked).
- **Checks**: `pnpm check` passes (lint, types, 40 tests, build, packed package, sizes); `pnpm test:demo` passes 4 browser tests.
- **Demo** in English and Japanese, reviewed by a Japanese reviewer; screenshots in `~/Projects/handoffs/nanori-2026-12-06/`.
- **Keywords**: 73, a superset of every competitor's except their brand names (gimei, seimei, type-gimei, node-gimei, browser-gimei) and "address" (no addresses here). PyPI and RubyGems were not checked.
- **A spot-check of 100 generated names** by the Japanese reviewer: about 78 fine. Fixed from it: katakana given names after 1945 and katakana mixed with kanji (マリ子) are left out as stage names; birth years follow the name's decades better (no more 2019 for every Reiwa child); kana names no longer show empty readings.

## Next

- **Per-kanji splits are sometimes wrong**: 落合 お+ちあい (should be おち+あい), 有栖 あ+りす, 冨塚 と+みづか, 蔵人 く+ろうど (a whole-word reading). The whole reading is right; only the split is off. Fix in the alignment in `scripts/build-data.mjs`: prefer splits where every kanji takes a known reading, and keep whole-word readings as one piece.
- **Names that do not fit the birth year** still come up (貞雄 in 2000, 桃華 in 1967), because Wikidata has few people born after 1990. Tightening how far `givenPool` widens the years would help.
- A few pen names and wrong genders remain (茜 流石, うい as male); a filter on occupation (writers, voice actors) would catch more.

- Create the GitHub repository and add the topics below; publish the first version (it needs the owner's npm login once).
- The family's documentation site and embed page, the CI workflows and the standard check, as in the other packages.
- A monthly refresh of the sources (`pnpm sources && pnpm data`), JMnedict included.
- More given names after 2010, if a ranking's owner gives permission.

## GitHub topics (20)

japanese, japanese-names, name-generator, japanese-name-generator, kanji, furigana, romaji, hepburn, hiragana, katakana, fake-data, test-data, mock-data, faker, seed-data, name-parser, typescript, wikidata, jmnedict, i18n

## How to rebuild

```sh
pnpm sources   # downloads Wikidata, Unihan and JMnedict to ~/Projects/backups/nanori/2026-12-06-sources (NANORI_SOURCES to change)
pnpm data      # rebuilds src/data, data/stats.json, docs/coverage.md, docs/strings-ja.md
pnpm check     # the gate
node scripts/dev.ts 8950          # the demo
node scripts/screenshots.ts       # phone and desk pictures, port 8951
```
