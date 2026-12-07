---
title: "TypeScript and Node"
section: how-to
order: 11
description: "Use the package's types, and make people in Node on a server or in a script."
---

The package ships its own types and runs on Node 22 or later and in any current browser. It is ES modules; Node 22.12 or later can also `require()` it.

## Types

```ts
import { checkGivenName, type Era, type Person, type PersonOptions, people } from "@johnmorrisdotca/nanori";

const era: Era = "showa";
const options: PersonOptions = { seed: "typed", era, gender: "female", today: "2026-12-07" };
const first: Person | undefined = people({ count: 3, ...options })[0];
console.log(first?.name.kanji, first?.birthYear, checkGivenName("翔太").ok);

export function refused(): void {
  // @ts-expect-error "heian" is not an era
  void people({ era: "heian" });
}
```

`Era`, `Person`, `PersonOptions` and the other types describe what the functions take and give, and every type is exported from the main entry and from `/full`. An era that does not exist is a type error, not a surprise at run time; the last function shows that, and the line before the call is the error TypeScript is told to expect. With `"moduleResolution": "bundler"`, `"node16"` or `"nodenext"`, every entry point has its types.

## In Node

```js
import { people } from "@johnmorrisdotca/nanori";

for (const one of people({ count: 3, seed: "demo", today: "2026-12-07" })) console.log(one.name.kanji, one.name.romaji);
```

From CommonJS on Node 22.12 or later, `const { people } = require("@johnmorrisdotca/nanori");` works too. The package is also a command, `nanori`: [Output](output.md) lists what it does.

## Test data for a test runner

Pin the package version in your lockfile and use the same entry point on replay. Save the seed, calendar day, dataset fingerprint and any other options together. Copy the value of `DATASET_VERSION` into the recipe when you create it. When the installed data differs, generation throws a `RangeError`.

```ts
import { DATASET_VERSION, people, toSQL, type PeopleOptions } from "@johnmorrisdotca/nanori";

// Save this JSON when you first make the fixture, and use the saved text on replay.
const saved = JSON.stringify({ count: 20, seed: "users-fixture", today: "2026-12-07", datasetVersion: DATASET_VERSION });
export const users = people(JSON.parse(saved) as PeopleOptions);
export const seedSql = toSQL(users, { table: "users", columns: ["family_kanji", "given_kanji", "family_kana", "given_kana", "birth_date"] });
console.log(users.length, seedSql.split("\n").length);
```

## Run the usage tests yourself

This repository's `pnpm test:usage` packs the package as npm packs it, installs it beside every file in `examples/`, and builds or runs each one: Node, TypeScript, Vite, webpack, React (and its server render), Vue, Svelte and Angular, and the two CDN pages and the iframe page in a browser. These guides hold those files word for word.
