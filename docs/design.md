# Design

Nanori makes realistic Japanese people for test data, seed data, demos and screenshots, and gives apps the helpers they need for real Japanese names. It is meant to do everything `nihon-name-generator` does and more, with names that are real and picked as often as real people carry them.

## What else exists (read 2026-12-06)

| Package or site | Names | Readings | Weighted by how common | Seed | Era |
|---|---|---|---|---|---|
| `nihon-name-generator` 1.0.0 | 331 family (266 different), about 2,100 given, many made by joining kanji (十広, 不二博) | one per name; romaji without long vowels | no | no | no |
| `gimei` 2.0.1, `ts-gimei` 0.3.4 (willnet/gimei data) | 500 family, about 13,200 given | kanji, hiragana, katakana, romaji | no | no | no |
| `japanese-name-generator` 0.2.0 | 1,262 family, 3,957 given | romaji only | no | no | no |
| `namae-ts` 1.1.1 | from ENAMDICT (its published package lacks the data file) | kanji, kana, romaji | no | no | no |
| `faker-ja-with-kana` 1.0.0 | 2,559 family, 1,238 given (Wikidata) | hiragana, Hepburn | no | through faker | no |
| `@faker-js/faker` 10 ja locale | 500 family, 279 given | none | no | yes | no |
| Behind the Name, Reedsy, other sites | a list or a generator; no data to use | some | no | no | some claim it |

None weights names by how common they are, none has eras, and only faker is seeded.

## Sources

Chosen, each recorded in `NOTICE.md` and `docs/provenance.md`:

- **Wikidata (CC0).** Every Japanese person with a birth date and a name in kana (P1814): about 200,000 people. Each gives one real family name and one real given name with their reading, a sex and a birth year; many give a place of birth. Counting them gives how common each name is, which sex carries a given name, which decades a given name belongs to, and which family names belong to which region. A name enters the data only when at least two people carry it, so a one-off pen name does not. Sumo wrestlers, rakugo and kabuki performers, professional wrestlers and haiku poets, who are known by stage or ring names, are left out.
- **Unihan, the Unicode Character Database (Unicode License v3).** For each kanji: a short English meaning, the stroke count, the readings, whether it is jōyō (常用漢字) or jinmeiyō (人名用漢字), and the links between old and new forms (髙 and 高).
- **JMnedict (EDRDG, CC BY-SA 4.0), opt-in only.** About 333,000 family and given names with their readings and whether a given name is male or female. It has no counts, so it is used only for look-ups ("every way to write Haruto") in the `/jmnedict` entry, never for picking names.

Looked at and not used:

- **Meiji Yasuda's yearly baby-name rankings (1912 to 2025) and Benesse's (2005 to 2026).** Both sites' terms forbid copying their content without permission (the quotes are in `docs/provenance.md`). They would make the 2010s and 2020s much better; using them needs permission.
- **KANJIDIC2 (EDRDG, CC BY-SA 4.0).** Its name readings (nanori) would be welcome, but it would make the main data share-alike. The readings real names give each kanji are taken from the Wikidata names instead.
- **Family-name ranking sites.** Their whole lists are proprietary databases; the counts from Wikidata are used instead.

## Data model

Each name is a line of text in a generated module (`src/data/`), split by `|`:

- family name: written form, reading with a `.` between the kanji's parts (`さ.とう`), people, people by region, themes (decided from the kanji and word lists in `scripts/themes.mjs`). Virtue, wisdom, strength, peace, beauty and joy are given to given names only（徳、知恵、強さ、平和、美しさ、喜びは下の名前だけに付けます）.
- given name: written form, reading with parts, men, women, people by decade from the 1860s, themes, and whom Wikidata's item for the name says it is for (m, f or u).
- kanji: character, short meaning, strokes, list (jōyō, jinmeiyō or other), the readings names give it with counts.

The reading of each kanji in a name is found by matching the name's reading against the kanji's Unihan readings and the forms they take in names: voiced (つか → づか), shortened with っ, and the stem of a verb or adjective (落ちる ochiru → おち in 落合 Ochiai, 有る aru → あり in 有栖 Arisu, 長い nagai → なが), with an old or new form's readings for a kanji that has few (冨 and 富); then against what other real names teach (a reading three names agree on is learnt). One unknown kanji may be guessed, but only when every other kanji takes a full reading, not a mere front part of one. A piece never starts with a small kana, ん or ー. A name read as a whole (熟字訓 jukujikun such as 明日香 Asuka, 長谷川 Hasegawa, 服部 Hattori, 蔵人 Kurōdo: a short list in `scripts/build-data.mjs`) or one no split fits honestly keeps its reading in one piece, and its furigana spans the whole name. `test/splits.test.ts` checks 115 names against the split a reader would give. The parts let romaji keep long vowels inside one kanji only (井上 is Inoue, 大野 is Ōno) and let furigana sit over each kanji.

The main entry holds the core: the 2,000 most common family names and the 3,000 most common given names, plus the most common of each decade. `/full` holds every name. `/jmnedict` holds the dictionary.

## Picking

A name is picked by weight: the number of people who carry it, among people born in the years asked for (by default 1950 to 2007, adults today), split by sex. "mixed" uses the square root of that, so less common names come up more; "rare" picks evenly among the names past the ones that cover the first 60% of people. A seed string drives a small generator (sfc32), so the same seed gives the same names everywhere. A birth date is drawn from the decades the given name's bearers were born in, then a day evenly among that decade's days that are inside the span asked for: an era from its first day to its last as the government lists them (Reiwa through `today`), a decade, or whole years, never after `today`. `today` is a calendar day; a `Date` is read as the day it is in Japan (UTC+9, no summer time), so ages are the same on every machine. Every option is checked before a cached pool is looked up.

A full name written the same as a famous living person's is drawn again (the given name, and every fourth time the family name too). "Famous" is a person of the source alive (no date of death, born in the last 110 years) with articles in 12 or more Wikimedia sites (`wikibase:sitelinks`; 6,940 people); the build keeps the top 20 bits of an FNV-1a hash of each such written name the entry's own names can make, sorted and packed as gaps (about 2 bytes a name), so the main entry carries only the names it could produce and no list of real people. A name that only shares a hash is drawn again for nothing, about once in 340 draws for a uniform hash. A lower bar (one or two articles: 15,301 names the main entry could make) would not fit its size budget. The written name is compared after spaces are dropped and old kanji forms are read as the new, so another reading cannot slip through. For this check only, a wider list of variant spellings (`src/famous-variants.ts`: 辺 邉, 吉 𠮷, 村 邨, 竜 龍 and more, and 々 as the character before it) is read as one too; `sameName` keeps to the pairs a source links. Readings are not compared: that would take common names away.

A given name counts for a decade only when it belongs there: two or more of its bearers were born within ten years either side, and its use, weighed against how many people of the data were born in each decade, has 15% or more there. So one 貞雄 (Sadao) born in 2000 does not make 貞雄 a name of the 2000s. The birth year is drawn only from the decades the name belongs to. When the years asked for hold fewer than 2,000 people (the 2010s and 2020s), the years are widened ten at a time until they do, and each name is weighed by how much of its use falls in the widened years, so the newest names come first; `widen: false` refuses instead.

Gender follows the bearers' sexes. Wikidata's given-name item (male, female or unisex given name) counts as one more bearer, so it settles a tie but never outweighs the people; a name still even is given only when `gender: "unisex"` is asked for.

People whose Wikidata entry records a pseudonym equal to their name, or a birth name in Japanese that does not contain their given name, are left out as pen or stage names; a birth name with only another family name is a marriage or adoption, and the person counts. So are people whose occupation gives them a stage or school name (sumo, rakugo, kabuki, professional wrestling, haiku, and the shamisen, nihon-buyō and jōruri schools), and a short list of school names that are not family names (清元 Kiyomoto, 常磐津 Tokiwazu, 富本, 杵屋, 稀音家, 豊竹, 花柳). Painters, calligraphers and potters born before 1912 were mostly known by an art name (号 gō, such as 五雲 Goun): their family name counts and their given name does not. A thin given name (three bearers or fewer) with one bearer recorded against what its last kanji marks for 97% of a hundred or more other bearers (花 in 夏花 Kahana) has that bearer's sex left out as a likely slip in the source.

## Licences

The code is MIT. The data keeps its sources' licences: the names are CC0, the kanji meanings and lists Unicode License v3, and the dictionary in `/jmnedict` CC BY-SA 4.0 under the EDRDG's conditions, as the jisho package does. `package.json` says `(MIT AND CC0-1.0 AND Unicode-3.0 AND CC-BY-SA-4.0)`. Nothing share-alike is in the main or `/full` entries.

## Limits, said plainly

- The counts are of notable people, not the whole population: more men than women, more people born 1920 to 1990 than after. Family names follow the population well; given names after 2010 are thin, so `era: "reiwa"` takes names from the nearest decades with data and says so in the docs.
- Meanings are Unihan's English and are short; they are not etymologies.
- Region counts follow where notable people were born, so a small region (Okinawa) has fewer names.
