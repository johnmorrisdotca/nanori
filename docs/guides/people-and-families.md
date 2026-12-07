---
title: "People and families"
section: how-to
order: 2
description: "Choose the seed, era, gender, rarity, region, themes and length of the names, make families, and what to expect for people born after 2010."
---

Every generator (`person`, `people`, `personStream`, `family`, `surname`, `surnames`, `givenName`, `givenNames`) takes one options object, and every option is optional. `person()` with nothing just works.

## Seeds

A seed is a string or a number. The same seed with the same options gives the same names on every machine, and `7` and `"7"` are the same seed.

```ts
import { people } from "@johnmorrisdotca/nanori";

const a = people({ count: 5, seed: "fixtures", today: "2026-12-07" });
const b = people({ count: 5, seed: "fixtures", today: "2026-12-07" });
console.log(JSON.stringify(a) === JSON.stringify(b));
```

`personStream` gives a function that returns the next person each time it is called, for a test that needs people one at a time, in the same order on every run.

```ts
import { personStream } from "@johnmorrisdotca/nanori";

const next = personStream({ seed: "queue", today: "2026-12-07" });
console.log(next().name.romaji, next().name.romaji, next({ gender: "female" }).name.romaji);
```

Give `personStream` or `fakerPerson` a `random` function to consume the same seeded sequence as your application. Each call to the function must return a number in `[0, 1)`. Use `random` in place of `seed`. To replay, reset that random source as well as pinning the date and dataset.

## Gender

`gender` is `"female"`, `"male"`, `"unisex"` or `"any"`. A name counts as male or female when at least four in five of the people who carry it are, and `"unisex"` picks the names both sexes carry. With `"any"`, `people` makes half women and half men; `femaleShare` changes the share and keeps it exact.

```ts
import { people } from "@johnmorrisdotca/nanori";

const rows = people({ count: 20, seed: "share", femaleShare: 0.75, today: "2026-12-07" });
console.log(rows.filter((p) => p.gender === "female").length, "of", rows.length);
```

## Eras and years

Given names change with the decades, and so do the people who carry them: 恵子 and 美智子 were common in the Shōwa years, 翔太 and 陽菜 later. `era` is `"meiji"`, `"taisho"`, `"showa"`, `"heisei"` or `"reiwa"`; `decade` is a decade such as `1980`; `born` is `{ from, to }` in years. The birth date is in those years, and the given name is one that people born then carry. The default is the years 1950 to 2007, adults today.

```ts
import { people } from "@johnmorrisdotca/nanori";

for (const era of ["taisho", "showa", "heisei"] as const) {
  const rows = people({ count: 3, seed: "eras", era, gender: "female", today: "2026-12-07" });
  console.log(era, rows.map((p) => `${p.given.kanji} ${p.birthYear}`));
}
console.log(people({ count: 3, seed: "decade", decade: 1980, today: "2026-12-07" }).map((p) => p.birthYear));
console.log(people({ count: 3, seed: "born", born: { from: 1990, to: 1995 }, today: "2026-12-07" }).map((p) => p.birthYear));
```

`era` and `decade` take precedence over `born`. Eras are exact to the day (`ERAS`): a Reiwa person is born on or after 2019-05-01 and no later than `today`, and a range that starts after `today`, or a year that is not whole, is a `RangeError`.

### The honest limit: people born after 2010

The counts come from the notable people in Wikidata, and there are few of them born after 2005. The yearly baby-name rankings forbid copying, so they are not used, and no other free source of recent names was found. When the years you ask for are thin, the default (`widen: true`) takes the given names from the nearest decades that have enough people, ten years at a time. The birth dates stay in the years you asked for. A child born in 2020 may therefore have a name that was common in the 2000s.

```ts
import { people } from "@johnmorrisdotca/nanori";

const rows = people({ count: 3, seed: "reiwa", era: "reiwa", today: "2026-12-07" });
console.log(rows.map((p) => `${p.given.kanji} ${p.birthYear}`));

try {
  people({ count: 3, seed: "reiwa", era: "reiwa", widen: false });
} catch (error) {
  console.log(error instanceof RangeError, error instanceof Error && error.message);
}
```

`widen: false` refuses instead and throws a `RangeError` that says so. The measurements are in `docs/coverage.md`.

## Rarity

`rarity` is how common the names are. `"common"` (the default) follows real life, so 佐藤 and 鈴木 come up as often as in a class list. `"mixed"` flattens the weights. `"rare"` picks only the less common names, evenly, for tests that need names a system has not seen.

```ts
import { people } from "@johnmorrisdotca/nanori";

for (const rarity of ["common", "mixed", "rare"] as const) {
  console.log(rarity, people({ count: 4, seed: "rarity", rarity, today: "2026-12-07" }).map((p) => p.family.kanji));
}
```

## Regions

`region` picks family names typical of where people were born: `"hokkaido"`, `"tohoku"`, `"kanto"`, `"chubu"`, `"kansai"`, `"chugoku"`, `"shikoku"`, `"kyushu"` or `"okinawa"`. `REGIONS` lists them.

```ts
import { surnames } from "@johnmorrisdotca/nanori";

console.log(surnames({ count: 4, seed: "region", region: "okinawa" }).map((s) => s.kanji));
```

## Themes and length

Names have themes drawn from the meanings of their kanji: sea, water, sky, seasons, flowers, plants, light, colours, virtue, wisdom, strength, peace, beauty, joy, animals, land, treasure, arts, numbers and birth-order. `themes` takes one or more, and `length` limits the number of characters (1 to 5). Writers use them to name characters.

```ts
import { givenNames } from "@johnmorrisdotca/nanori";

console.log(givenNames({ count: 5, seed: "sea", themes: ["sea"] }).map((g) => `${g.kanji} ${g.themes.join("+")}`));
console.log(givenNames({ count: 5, seed: "one", length: 1, gender: "male" }).map((g) => g.kanji));
```

## Families

`family` makes two parents and their children with one family name, no given name twice, and birth years that fit: the parents are older than the children by a generation.

```ts
import { family } from "@johnmorrisdotca/nanori";

const house = family({ seed: "house", children: 2, today: "2026-12-07" });
console.log(house.family.kanji);
console.log(house.parents.map((p) => `${p.given.kanji} ${p.birthYear}`));
console.log(house.children.map((p) => `${p.given.kanji} ${p.birthYear}`));
```

## Unique people at scale

`people` never gives the same name with the same reading twice unless `unique: false`, and 10,000 people take under 0.1 second. A name that is written one way and read two ways (清 as きよし and as きよ, say) may come up once for each reading; `unique: "written"` stops that too. With `gender: "any"` exactly `round(count × femaleShare)` of them are women.

No full name is written the same as a famous living person's (one with Wikipedia articles in ten or more languages): such a draw is made again, whatever its reading. `avoidFamous: false` turns that off, and `exclude` adds your own names (`exclude: ["山田太郎"]`).

```ts
import { people } from "@johnmorrisdotca/nanori";

const crowd = people({ count: 10000, seed: "crowd", today: "2026-12-07" });
console.log(crowd.length, new Set(crowd.map((p) => p.name.kanji + p.name.hiragana)).size);
```

An option that cannot be met, such as a `length` no name has, is a `RangeError` whose message says what is allowed.
