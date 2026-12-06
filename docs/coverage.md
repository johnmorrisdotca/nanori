# Coverage

Measured from the data built on 2026-12-06 (`data/stats.json`, written by `pnpm data`; this page by `node scripts/coverage.mjs`).

## People the counts come from

- 108,547 Japanese people in Wikidata with a birth date (1868 on) and a name in kana; 103,759 split into family and given name; 102,546 kept (both names well formed).

## Family names

- 7,061 family names (kanji with reading) carried by at least two people; 14,841 seen in all.
- The main import holds the 2,000 most common, which cover **83.3%** of the people counted; `/full` holds all 7,061, which cover 92.4%.
- 7,014 of them have each kanji's share of the reading.

## Given names

- 10,399 given names (written form with reading) carried by at least two people; 31,629 seen in all; 3,367 different readings.
- Mostly male: 8,864; mostly female: 1,414; the rest borne by both.
- The main import holds 3,009: the most common overall and the most common of every decade.
- 10,112 of them have each kanji's share of the reading.

People counted by the decade they were born in (this is what eras are drawn from):

| Decade | People |
|---|---|
| 1860s | 322 |
| 1870s | 1,732 |
| 1880s | 2,620 |
| 1890s | 3,579 |
| 1900s | 5,047 |
| 1910s | 5,070 |
| 1920s | 7,271 |
| 1930s | 9,746 |
| 1940s | 12,860 |
| 1950s | 14,023 |
| 1960s | 14,433 |
| 1970s | 4,412 |
| 1980s | 0 |
| 1990s | 0 |
| 2000s | 0 |
| 2010s | 0 |
| 2020s | 0 |

## Regions (family names by where people were born)

| Region | People |
|---|---|
| hokkaido | 0 |
| tohoku | 0 |
| kanto | 0 |
| chubu | 0 |
| kansai | 0 |
| chugoku | 0 |
| shikoku | 0 |
| kyushu | 0 |
| okinawa | 0 |

## Kanji

- 2,140 jōyō (常用漢字) and 864 jinmeiyō (人名用漢字) kanji, all in `/full` with meaning and strokes; 1,681 different kanji appear in the names; 1,575 have the readings real names give them, with counts.
- 35 old and variant forms (異体字) with their standard forms.

## The dictionary (`/jmnedict`, opt-in)

- 333,047 family and given name entries of JMnedict (created 2026-12-06), under 102,300 readings.

## Known to be missing

- **Given names after 2010.** Few notable people were born after 2005, so the 2010s and 2020s have few names; `era: "reiwa"` and `decade: 2020` take names from the nearest decades with data (the birth dates stay in the years asked for). The yearly rankings that would fix this (Meiji Yasuda, Benesse) need their owners' permission (`docs/provenance.md`).
- **Women's names.** Notable people are mostly men, more so before 1950, so there are fewer female names than male; every name is still a real one.
- **Rare family names.** A family name carried by fewer than two notable people is not in the generator; JMnedict (`/jmnedict`) has about 140,000 family-name spellings for look-ups.
- **Name readings (nanori) of a kanji that no counted name uses.** Unihan's readings are used for checking furigana; KANJIDIC2's nanori are not used (share-alike).
- **Meanings** are Unihan's short English glosses, not etymologies, and are in English in both languages.
