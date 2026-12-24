# Coverage

Measured from the data built on 2026-12-06 (`data/stats.json`, written by `pnpm data`; this page by `node scripts/coverage.mjs`).

## People the counts come from

- 164,152 Japanese people in Wikidata with a birth date (1868 on) and a name in kana; 156,869 split into family and given name; 152,024 kept (both names well formed).
- Left out: people known by a stage or ring name by their work (sumo, rakugo, kabuki, professional wrestling, haiku, and the shamisen, nihon-buyō and jōruri schools, whose names such as 清元 Kiyomoto are not family names), and 1,340 more whose Wikidata entry records a pseudonym equal to their name, or a birth name in Japanese that does not hold their given name (pen and stage names such as 泉 鏡花 Izumi Kyōka, born 泉 鏡太郎). The given names of 668 painters, calligraphers and potters born before 1912, mostly art names (号 gō, such as 五雲 Goun), are not counted; their family names are.
- Famous living people: 6,940 of the people are alive and have Wikipedia articles in 12 or more languages; 3,092 of their full names can be made from the main import and 2,150 more from `/full`, and generation draws again whenever it makes one (stored as hashes).

## Family names

- 9,234 family names (kanji with reading) carried by at least two people; 18,981 seen in all.
- The main import holds the 2,000 most common, which cover **76.1%** of all 152,024 people counted (81.3% of those whose family name is kept); `/full` holds all 9,234, which cover 93.6% of all the people counted.
- 9,097 of them have each kanji's share of the reading.

## Given names

- 14,553 given names (written form with reading) carried by at least two people; 42,859 seen in all; 3,880 different readings.
- Mostly male: 11,023; mostly female: 3,353; the rest borne by both. 3,456 also have a Wikidata given-name item saying whom the name is for, which settles a tie; a name still even (one man, one woman) is given only when `gender: "unisex"` is asked for.
- The main import holds 3,023: the most common overall and the most common of every decade.
- 13,963 of them have each kanji's share of the reading. A name read as a whole (熟字訓 jukujikun such as 明日香 Asuka, 長谷川 Hasegawa, 服部 Hattori) has no split: its furigana goes over the whole name. `test/splits.test.ts` holds 115 names whose split a reader would give.

People counted by the decade they were born in (this is what eras are drawn from):

| Decade | People |
|---|---|
| 1860s | 319 |
| 1870s | 1,673 |
| 1880s | 2,517 |
| 1890s | 3,413 |
| 1900s | 4,789 |
| 1910s | 4,907 |
| 1920s | 7,090 |
| 1930s | 9,578 |
| 1940s | 12,747 |
| 1950s | 14,022 |
| 1960s | 14,710 |
| 1970s | 15,376 |
| 1980s | 16,725 |
| 1990s | 12,302 |
| 2000s | 2,599 |
| 2010s | 37 |
| 2020s | 1 |

## Regions (family names by where people were born)

| Region | People |
|---|---|
| hokkaido | 4,223 |
| tohoku | 5,984 |
| kanto | 37,344 |
| chubu | 11,197 |
| kansai | 16,815 |
| chugoku | 4,554 |
| shikoku | 2,511 |
| kyushu | 8,735 |
| okinawa | 574 |

## Kanji

- 2,136 jōyō (常用漢字) and 864 jinmeiyō (人名用漢字) kanji, and the everyday forms 剥, 叱, 填 and 頬 of four jōyō kanji, all in `/full` with meaning and strokes; 1,821 different kanji appear in the names; 1,713 have the readings real names give them, with counts.
- 38 old and variant forms (異体字) with their standard forms.

## The dictionary (`/jmnedict`, opt-in)

- 333,047 family and given name entries of JMnedict (created 2026-12-06), under 102,318 readings.

## How believable the people are, measured

`node scripts/quality.ts` makes 500 people (80 from each era with seed measure-<era>, 100 with the default years with seed measure-default; today 2026-12-07) and checks each against the data: is the given name used near the birth year (a tenth or more of its bearers born within 15 years either side), and do its bearers' sexes agree with the person's.

| | First version (4b9bc90) | Now |
|---|---|---|
| Given name far from the birth year, all 500 | 51 | 36 |
| the same, leaving out Reiwa | 41 of 420 | 6 of 420 |
| the same, Reiwa only | 10 of 80 | 30 of 80 |
| Different given names among 200 Reiwa boys, 200 Reiwa girls | 13, 20 | 144, 160 |
| Given name whose bearers are mostly the other sex | 0 | 0 |
| Given name with fewer than two bearers of known sex | 2 | 0 |
| Names borne equally by men and women, given to men | 206 names | 0 |
| People with a recorded pen or stage name counted | 1,348 | 0 |
| Known splits wrong (`test/splits.test.ts`) | 16 of 115 | 0 of 115 |

By era, now: Meiji 5, Taishō 1, Shōwa 0, Heisei 0, Reiwa 30 of 80, and 0 of 100 with the default years. A name belongs to a decade only when two or more of its bearers were born within ten years either side and, weighed against how many people of the data were born then, 15% or more of its use falls there; a single stray bearer (a 貞雄 Sadao born in 2000, a 洋子 Yōko in the 1900s) no longer counts. Reiwa is the exception: the first version drew Reiwa children from the few dozen notable people born after 2010, so they were "in era" but the same handful of names again and again; now they draw from the 2000s and later, favouring the names most used then (太陽 Taiyō, 唯翔 Yuito, 咲良 Sakura, 莉子 Riko), and are varied, but many of their names' bearers were born before 2005, which the strict 15-year test counts as off (below).

A Japanese reviewer read freshly generated people, 20 for each era and sex (200 a round), and marked each fine or not. First version: 78 of 100 fine. 2026-12-07, first round: 188 of 200 (10 names out of era, 1 gender, 1 reading), which led to the stricter decade rule; second round, new seeds: 192 of 200 (6 kanji splits of 三郎 Saburō, 初子 Hatsuko and 敦子 Atsuko, since fixed and in `test/splits.test.ts`; 1 art name, 五雲 Goun; 1 dated name, 良子 Ryōko for 1986). Of 40 Reiwa children, 12 read as dated in the first round and 5 in the second. Still open: art names (号 gō) of Meiji painters and poets that Wikidata does not mark, and a full name that happens to be a famous person's (大島 優子 Ōshima Yūko).

## Known to be missing

- **Given names after 2010.** Few notable people were born after 2005 (37 in the 2010s, 1 in the 2020s), so `era: "reiwa"`, `decade: 2010` and `decade: 2020` take their given names from the nearest decades that hold at least 2,000 people, in practice the 2000s and the 1990s; the birth dates stay in the years asked for. `widen: false` turns this off and uses only names with bearers born in the years asked for (few, and an error when there are none). **No source of recent given names that is free to reuse was found** (searched 2026-12-07): the yearly rankings (Meiji Yasuda, Benesse たまひよ, Baby Calendar) forbid copying, and so do the datasets built from them (the 2020 BMC Research Notes data of 2004 to 2018, the namae-bc corpus); the government publishes births by number, not by name; the city that publishes a few top names (Funabashi) keeps all rights. Wikidata's given-name items (CC0) give names, readings and sex but no years. Asking a ranking's owner for permission is the way to fix it (`docs/provenance.md`).
- **Women's names.** Notable people are mostly men, more so before 1950, so there are fewer female names than male; every name is still a real one.
- **Rare family names.** A family name carried by fewer than two notable people is not in the generator; JMnedict (`/jmnedict`) has about 140,000 family-name spellings for look-ups.
- **Name readings (nanori) of a kanji that no counted name uses.** Unihan's readings are used for checking furigana; KANJIDIC2's nanori are not used (share-alike).
- **Meanings** are Unihan's short English glosses, not etymologies, and are in English in both languages.
