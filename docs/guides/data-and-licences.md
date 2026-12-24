---
title: "Where the names come from, and their licences"
section: explanation
order: 5
description: "The sources of the names, what each licence asks of you, what was looked at and not used, and how complete the data is."
---

Every name in the output comes from a named real-name source. No name is made by joining kanji or readings, and no list from a site whose terms forbid copying is used. `NOTICE.md` holds the licences and `docs/provenance.md` holds every address, date and field.

## The sources

| Source | What was taken | Licence | Where it is |
| --- | --- | --- | --- |
| Wikidata | Japanese people with a birth date and a name in kana: family names, given names, readings, sex, birth year and place of birth | CC0 1.0 | the main import and `/full` |
| Unihan | kanji meanings, readings, stroke counts, the jōyō and jinmeiyō marks and the links between old and new forms | Unicode License v3 | the main import and `/full` |
| JMnedict, of the Electronic Dictionary Research and Development Group (EDRDG) | the written forms, readings and kind of family and given name entries | CC BY-SA 4.0 and the Group's conditions | `/jmnedict` only |

The code is MIT. The package's `license` field lists all four, because the package carries all four kinds of data; which one applies to your build depends on the entries you import.

## What a licence asks of you

- **The main import and `/full`** hold names from Wikidata (CC0, no credit needed) and kanji facts from Unihan (Unicode License v3, whose notice travels in `NOTICE.md` and `LICENSES/`). Nothing there is share-alike.
- **`/jmnedict`** is the only entry with CC BY-SA 4.0 data. A page or an app that shows names from it must say so on that screen: the entry exports `JMNEDICT_CREDIT`, the line to show. Code that merely imports it is not changed by the licence and stays under its own, but the table is shared alike. If you cannot accept that, do not import `/jmnedict`: nothing else depends on it. As the Group's licence asks of a software package, copies of its licence and of the JMnedict documentation (the documentation page and the DTD at the head of the file) are in the package, in `LICENSES/EDRDG/`.

```ts
import { JMNEDICT_CREDIT, isDictionaryName } from "@johnmorrisdotca/nanori/jmnedict";

console.log(isDictionaryName("林", "はやし"));
console.log(JMNEDICT_CREDIT);
```

## How a person becomes data

Wikidata gives each person's name in kana, with a space between the family name and the given name. The written name is split the same way, by the family name's own item when it has one, and otherwise where an already known name with that reading fits. A name is kept when at least two people carry it, so one person's name is never in the data. The result is 9,234 family names and 14,553 given names. The 2,000 most common family names cover 76% of the people counted (`/full`: 94%).

Stage and pen names are left out where Wikidata records them: sumo wrestlers, rakugo performers, kabuki actors, professional wrestlers, haiku poets, shamisen players, nihon-buyō dancers and jōruri chanters by occupation, and anyone whose entry records a pseudonym equal to their name or a birth name that does not hold their given name. The given names of painters, calligraphers and potters born before 1912, mostly art names (号 gō), are not counted; the list of them stops short, so some are. Some remain where Wikidata does not say.

Separately, Wikidata says which of the people are alive and widely written about. Their full names are stored as hashes, and no generated person is given one.

## What was looked at and not used

- **The baby-name rankings** of Meiji Yasuda Life and Benesse's たまひよ would make the eras much better, but their terms forbid copying without permission. They are not used. Asking their owners is the package owner's call.
- **KANJIDIC2** is CC BY-SA 4.0 and would make the main data share-alike. The readings that names give each kanji are counted from the Wikidata names instead.
- **Surname ranking sites**, **other packages' lists** (`nihon-name-generator`, gimei, faker's ja locale) and **Wikipedia's lists** are not copied. Other packages are compared against, never copied.
- **Recent given names**: no source free to reuse was found. See [People and families](people-and-families.md) for what that means for people born after 2010.

## How complete it is

The counts are of notable people in Wikidata, not of the whole population. There are more men than women and more people born from 1920 to 1990 than at the edges. Family names follow the population well. Given names after 2010 are thin: 37 people born in the 2010s and one in the 2020s are in the data. `docs/coverage.md` has every count, by decade and by region, and the measurement of how believable the generated people are.

## Keeping the data current

The data is generated: `pnpm sources` downloads the raw files to a folder outside the repository, and `pnpm data` rebuilds `src/data/`, `data/stats.json` and `docs/coverage.md` from them. `pnpm refresh` does both for a new month, writing the raw files to a dated folder. The date and the SHA-256 of every file used are in `data/stats.json`.
