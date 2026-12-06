---
title: "Getting started"
section: tutorial
order: 1
description: "Install the package, make one person and many, keep the same people with a seed, and meet the helpers for real Japanese names."
---

## Install

```sh
npm install @johnmorrisdotca/nanori
```

There are no dependencies, and the package is ES modules with types. It runs in Node 22 and later and in every browser that runs ES2022.

## Make a person

`person` picks a real family name and a real given name, as often as real people carry them, and gives the name in every script a form may ask for.

```ts
import { person } from "@johnmorrisdotca/nanori";

const p = person({ seed: "demo", today: "2026-12-07" });
console.log(p.name.kanji);
console.log(p.name.katakana);
console.log(p.name.romaji);
console.log(p.birthYear, p.age, p.gender);
```

The kanji, the hiragana, the katakana (the フリガナ, furigana, that forms ask for), the half-width katakana, the Hepburn romaji (`Nagano Takako`), plain ASCII and the passport style (`NAGANO TAKAKO`) are all there. Each kanji of a name also has its own reading and its English meaning, in `p.family.parts` and `p.given.parts`.

## Keep the same people

A `seed` gives the same people on every machine and in every browser, and `today` fixes the date that ages are counted to. With both set, a test or a screenshot never changes.

```ts
import { people } from "@johnmorrisdotca/nanori";

const rows = people({ count: 3, seed: "fixtures", today: "2026-12-07" });
console.log(rows.map((p) => `${p.name.kanji} ${p.name.romaji}`));
```

Without a seed, every call gives different people. Without `today`, ages count to today, so a seeded person has a birthday and gets a year older.

## Choose who they are

Every generator takes the same options. Ask for women born in the Shōwa era whose family names are from Okinawa:

```ts
import { people } from "@johnmorrisdotca/nanori";

const rows = people({ count: 3, seed: "okinawa", gender: "female", era: "showa", region: "okinawa", today: "2026-12-07" });
console.log(rows.map((p) => `${p.name.kanji} ${p.birthYear}`));
```

[People and families](people-and-families.md) goes through every option.

## Handle real names

The same package holds the helpers an app needs for names people type: split a full name, check a furigana, convert kana and romaji, sort by reading. [Names in forms](names-in-forms.md) shows each one.

```ts
import { splitName, toKatakana } from "@johnmorrisdotca/nanori";

console.log(splitName("山田太郎")?.family, toKatakana("やまだ"));
```

## The entry points

The main import holds the 2,000 most common family names (81% of the people counted) and 3,024 given names, and stays small. `@johnmorrisdotca/nanori/full` holds every name the sources give, 9,240 family names and 14,625 given names, and costs more to load. `@johnmorrisdotca/nanori/jmnedict` is a dictionary of names for lookups; it holds nothing to generate from. `/kana` and `/romaji` hold the converters alone, a few kilobytes. [Data and licences](data-and-licences.md) says where each comes from.

From a terminal, with nothing installed:

```sh
npx @johnmorrisdotca/nanori --count 5 --seed demo
```

## Where next

- [People and families](people-and-families.md): eras, gender, rarity, regions, themes, and the limit for people born after 2010.
- [Names in forms](names-in-forms.md): split, check, convert and sort.
- [Output](output.md): formats, CSV, JSON, SQL and the command line.
- [React, Vue, Svelte and Angular](frameworks.md), [a plain page and a CDN](html-and-cdn.md), [Vite and webpack](bundlers.md) and [an iframe](embed-in-an-iframe.md).
