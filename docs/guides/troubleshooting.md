---
title: "Troubleshooting and questions"
section: troubleshooting
order: 6
description: "Why a name is missing, why a person's name does not fit their birth year, why a reading is flagged, and other questions."
---

## The same seed gives different ages

Ages count to today unless `today` is given, so a seeded person has a birthday and gets a year older. Pass `today: "2026-12-07"` (or any date) wherever the output must never change.

## A name I know is not in the data

The main import holds the 2,000 most common family names and 3,024 given names. Import `@johnmorrisdotca/nanori/full` for 9,240 and 14,625. A name is in the data only when at least two people in Wikidata carry it, so a rare name may be in `/jmnedict` (a dictionary, with no counts) and not in `/full`. `isDictionaryName("名前")` from `/jmnedict` tells you.

## A given name does not fit the birth year

Wikidata has few people born after 2005, so for those years the generator takes given names from the nearest decades with enough people: a child born in 2020 may have a name that was common in the 2000s. Set `widen: false` to refuse instead, which throws a `RangeError`. See [People and families](people-and-families.md).

## A person has a name that looks like a pen name or the wrong gender

Pen and stage names are left out where Wikidata records the person's birth name or pseudonym, and some remain where it does not. A few given names are borne by people of both sexes and are given for `gender: "unisex"`. Use the `rarity` and `themes` options to steer, or filter the result.

## A name is read as a whole, with no split

A name read as a whole (熟字訓 jukujikun: 明日香 Asuka, 長谷川 Hasegawa) has no reading for each kanji. `parts[i].reading` is null for it, and `ruby` puts the whole reading over the whole name.

## `checkReading` says "unlikely" for a real name

Name readings are free in Japan: parents choose them, and a reading that no dictionary lists can be a real one. The verdict is a hint to ask the person again, never a rule.

## `splitName` splits a name in the wrong place

A name written without a space is ambiguous: 山田太郎 is clear, but a name of two kanji and two kanji is a guess from the names real people carry. A low `confidence` is the signal to ask. A reading as the second argument, or a space in the text, makes it sure.

## The CSV shows garbled text in Excel

Excel needs a byte order mark to read UTF-8. Put `"﻿"` before the text of `toCSV`.

## A name is shown as boxes or in the wrong font

The text is correct and the font has no glyph for it, or the page is not marked Japanese. Set `lang="ja"` on the element that shows a Japanese name, so a browser picks a Japanese font and the right forms of the kanji.

## Does it work in the browser?

Yes, in every browser that runs ES2022, with no Node-only code. The main import is about 300 KB minified (124 KB gzipped). See [Vite and webpack](bundlers.md) and [a plain page and a CDN](html-and-cdn.md).

## Can I use it in place of faker's ja locale or `nihon-name-generator`?

Yes. `fakerPerson` is a faker-style API, and `generateSurnames`, `generateGivenNames`, `generateFullNames`, `searchNames`, `getAvailableTags` and `getStats` are the `nihon-name-generator` API, so code written for either keeps working.
