# Coverage

Measured from the data built on 2026-12-06 (`data/stats.json`, written by `pnpm data`; this page by `node scripts/coverage.mjs`).

## People the counts come from

- 164,228 Japanese people in Wikidata with a birth date (1868 on) and a name in kana; 156,923 split into family and given name; 153,318 kept (both names well formed).

## Family names

- 9,310 family names (kanji with reading) carried by at least two people; 19,095 seen in all.
- The main import holds the 2,000 most common, which cover **81.1%** of the people counted; `/full` holds all 9,310, which cover 93.6%.
- 9,248 of them have each kanji's share of the reading.

## Given names

- 14,739 given names (written form with reading) carried by at least two people; 43,595 seen in all; 3,953 different readings.
- Mostly male: 11,161; mostly female: 3,374; the rest borne by both.
- The main import holds 3,024: the most common overall and the most common of every decade.
- 14,193 of them have each kanji's share of the reading.

People counted by the decade they were born in (this is what eras are drawn from):

| Decade | People |
|---|---|
| 1860s | 326 |
| 1870s | 1,726 |
| 1880s | 2,591 |
| 1890s | 3,539 |
| 1900s | 4,988 |
| 1910s | 4,986 |
| 1920s | 7,187 |
| 1930s | 9,730 |
| 1940s | 12,901 |
| 1950s | 14,168 |
| 1960s | 14,836 |
| 1970s | 15,468 |
| 1980s | 16,788 |
| 1990s | 12,336 |
| 2000s | 2,609 |
| 2010s | 38 |
| 2020s | 1 |

## Regions (family names by where people were born)

| Region | People |
|---|---|
| hokkaido | 4,257 |
| tohoku | 6,068 |
| kanto | 37,825 |
| chubu | 11,322 |
| kansai | 16,991 |
| chugoku | 4,617 |
| shikoku | 2,533 |
| kyushu | 8,831 |
| okinawa | 580 |

## Kanji

- 2,140 jōyō (常用漢字) and 864 jinmeiyō (人名用漢字) kanji, all in `/full` with meaning and strokes; 1,830 different kanji appear in the names; 1,737 have the readings real names give them, with counts.
- 35 old and variant forms (異体字) with their standard forms.

## The dictionary (`/jmnedict`, opt-in)

- 333,047 family and given name entries of JMnedict (created 2026-12-06), under 102,300 readings.

## Known to be missing

- **Given names after 2010.** Few notable people were born after 2005, so the 2010s and 2020s have few names; `era: "reiwa"` and `decade: 2020` take names from the nearest decades with data (the birth dates stay in the years asked for). The yearly rankings that would fix this (Meiji Yasuda, Benesse) need their owners' permission (`docs/provenance.md`).
- **Women's names.** Notable people are mostly men, more so before 1950, so there are fewer female names than male; every name is still a real one.
- **Rare family names.** A family name carried by fewer than two notable people is not in the generator; JMnedict (`/jmnedict`) has about 140,000 family-name spellings for look-ups.
- **Name readings (nanori) of a kanji that no counted name uses.** Unihan's readings are used for checking furigana; KANJIDIC2's nanori are not used (share-alike).
- **Meanings** are Unihan's short English glosses, not etymologies, and are in English in both languages.
