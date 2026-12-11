# Nanori 名乗り

**Nanori** is a Japanese name generator for test data, seed data and fiction: it makes realistic Japanese people from real family and given names, picked as often as real people carry them, with kanji, hiragana, katakana furigana, Hepburn romaji, gender, era and birth date, and it gives apps the helpers they need for real Japanese names (split a full name, convert kana and romaji, sort by reading, check furigana and name kanji). The name has two meanings: 名乗り (nanori) is "giving one's name", and nanori are also the kanji readings used only in names.

Try it in the browser: [johnmorrisdotca.github.io/nanori](https://johnmorrisdotca.github.io/nanori/).

<table align="center">
<tr>
<td align="center" valign="top">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/johnmorrisdotca/nanori/main/docs/images/desk-dark.png">
<img src="https://raw.githubusercontent.com/johnmorrisdotca/nanori/main/docs/images/desk-light.png" alt="The demo on a desk: the header, five tabs, rows of buttons for kind, gender, era, how common and how many, a seed box, and cards of Japanese people with furigana, romaji, katakana, birth year and the meaning of each kanji." width="560">
</picture><br>
<em>On a desk: the Generate tab, with twelve people from the seed "sakura".</em>
</td>
<td align="center" valign="top">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/johnmorrisdotca/nanori/main/docs/images/phone-dark.png">
<img src="https://raw.githubusercontent.com/johnmorrisdotca/nanori/main/docs/images/phone-light.png" alt="The demo on a phone: the header, the tabs, the seed box and cards of Japanese people with furigana, romaji, katakana and meanings." width="240">
</picture><br>
<em>On a phone: the same names, two to a row.</em>
</td>
</tr>
</table>

## In 30 seconds

```sh
npx @johnmorrisdotca/nanori --count 5 --seed demo --today 2026-12-07
```

```ts
import { person, people, toCSV } from "@johnmorrisdotca/nanori";

const p = person({ seed: "demo", today: "2026-12-07" });
p.name.kanji;    // "永野 貴子"
p.name.katakana; // "ナガノ タカコ"
p.name.romaji;   // "Nagano Takako"
p.birthYear;     // 1974, a year people named 貴子 were born in

const rows = people({ count: 500, seed: "fixtures", today: "2026-12-07" }); // the same 500 people on every machine
toCSV(rows);
```

For repeatable fixtures, pin the package version, import the same entry point, and save the generator options with a fixed `seed`, `today` and `datasetVersion`. Save the value of `DATASET_VERSION` as a literal so a data change raises an error during replay. See the [fixture recipe](docs/guides/typescript-and-node.md#test-data-for-a-test-runner).

## Who it is for

- Developers and designers who need realistic Japanese people for test data, seed data, demos and screenshots, in place of faker's small ja locale.
- Developers handling real Japanese names in forms: splitting a full name, converting kana and romaji, checking a furigana field, sorting by reading, and testing with the names that break systems.
- Writers and game makers naming characters by era, gender and theme.

## Features

### What's in it

- **Real names, weighted by how common they are.** 9,234 family names and 14,553 given names, each carried by at least two real people (Wikidata, CC0). 佐藤 comes up as often as it does in a class list; nothing is made by joining kanji.
- **`rarity`**: `common` (true to life, the default), `mixed`, or `rare`.
- **Seeded**: a seed string gives the same names on every machine and in every browser.
- **Every way to write a name**: kanji, hiragana, katakana, half-width katakana, Hepburn with long-vowel marks (Satō), plain ASCII (Sato) and passport style (SATO, HOMMA), and each kanji with the reading it takes and its meaning.
- **Eras that the data supports**: given names by the decade their bearers were born in, from the 1870s; `era: "showa"` or `decade: 1950` gives names that people born then carry (恵子, 美智子, 雅之), a birth date in those years and an age.
- **Many readings, many spellings**: `waysToWrite("Hiroshi")` (20 spellings from the main import, 76 from `/full`) and `readingsOf("林")`, from real people's names; newer names such as Haruto are in `/full` (7) and `/jmnedict` (27), which adds JMnedict's name entries.
- **Order, honorifics and furigana**: Japanese or Western order, さん, 様, 君, ちゃん, 先生, and ruby HTML with each kanji over its own reading (and a whole-word reading over the whole name).
- **Regions**: family names typical of Okinawa, Tōhoku and seven other regions, from where people were born.
- **Themes**: 20 themes from the kanji's meanings (sea, sky, seasons, flowers, colours, virtue, numbers, birth order and more).
- **Validation**: is a kanji allowed in a given name today (jōyō and jinmeiyō, all 2,140 + 864), stroke counts, does a furigana fit a name, old kanji forms (髙 and 高).
- **Test data at scale**: `people({ count: 10000 })` in under 0.1 s, unique full names (by written name and reading, or by written name alone with `unique: "written"`), exact gender balance, CSV, JSON and SQL.
- **Safe for screenshots**: a full name written like a famous living person's (木村 拓哉 Kimura Takuya) is drawn again, and `exclude` takes your own list.
- **Families**: `family()` gives two parents and children sharing one family name, with birth years that fit.
- **A command line** that prints a table or writes CSV, JSON or SQL.
- **The `nihon-name-generator` API** (`generateSurnames`, `generateGivenNames`, `generateFullNames`, `searchNames`, `getAvailableTags`, `getStats`) and a faker-style `fakerPerson()`, so it can stand in for either.
- TypeScript, ESM, no runtime dependencies, Node 22+ and every modern browser.

### Compared with nihon-name-generator

Measured on 2026-12-07 (theirs from version 1.0.0's `lib/database.js`; ours from `data/stats.json`).

| | nihon-name-generator 1.0.0 | nanori |
|---|---|---|
| Family names | 331 rows, 266 different | 2,000 in the main import, 9,234 in `/full` |
| Given names | 2,106 rows, some made by joining kanji (十広, 不二博) | 3,023 in the main import, 14,553 in `/full`, all carried by real people |
| Picked by how common | no (佐藤 as likely as the rarest) | yes, with `rarity` |
| Seed | no | yes |
| Readings per written name | one | all that real people use (25 ways to write きよし Kiyoshi) |
| Romaji | without long vowels (Sato) | Hepburn with marks, ASCII and passport |
| Katakana, half-width katakana | no | yes |
| Per-kanji reading and meaning | no | yes |
| Era or birth year | no | by decade, 1870s on |
| Tags | 8 | 20 themes |
| Count per call | at most 10 | any (10,000 in under 0.1 s) |
| Unique people, families, CSV/JSON/SQL, CLI | no | yes |
| Name helpers (split, convert, sort, validate) | no | yes |
| Types | no | TypeScript |
| Module | CommonJS | ESM (and `require` on Node 22+) |
| Size, bundled and minified (gzip) | 280 KB (41 KB) | main import 321 KB (132 KB); `/full` 1.2 MB (403 KB); `toRomaji` alone 6 KB (3 KB) |

## Use it in your project

### Install

```sh
npm install @johnmorrisdotca/nanori
```

The main import holds the most common names and stays small; import `@johnmorrisdotca/nanori/full` for every name, and `@johnmorrisdotca/nanori/jmnedict` for dictionary look-ups. `/kana` and `/romaji` hold the converters alone.

### In a page, from a CDN

A plain page needs no build step: import the module from jsDelivr (or unpkg) and write the names.

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Nanori from jsDelivr</title>
  </head>
  <body>
    <ul id="people" lang="ja"></ul>
    <script type="module">
      import { people } from "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/nanori/dist/index.js";

      const items = people({ count: 5, seed: "demo", today: "2026-12-07" }).map((one) =>
        Object.assign(document.createElement("li"), { textContent: `${one.name.kanji} ${one.name.romaji}` }),
      );
      document.querySelector("#people").replaceChildren(...items);
    </script>
  </body>
</html>
```

`/kana` and `/romaji` are small files of their own, so a page that only converts kana loads a few kilobytes: `https://unpkg.com/@johnmorrisdotca/nanori/dist/kana.js` and `.../romaji.js`.

### With a bundler: Vite and webpack

Import it like any package; the bundler keeps only what the page uses. With Vite:

```ts
import { people } from "@johnmorrisdotca/nanori";

const items = people({ count: 5, seed: "demo", today: "2026-12-07" }).map((one) =>
  Object.assign(document.createElement("li"), { textContent: `${one.name.kanji} ${one.name.romaji}` }),
);
document.querySelector("#people")!.replaceChildren(...items);
```

webpack takes the same import (see [docs/guides/bundlers.md](docs/guides/bundlers.md) for its config).

### React, Vue, Svelte and Angular

The names come back at once, with no `await`, so a component computes them in one line. React:

```tsx
import { people } from "@johnmorrisdotca/nanori";
import { useMemo } from "react";

export function PeopleList({ seed }: { seed: string }) {
  const rows = useMemo(() => people({ count: 5, seed, today: "2026-12-07" }), [seed]);
  return (
    <ul id="people" lang="ja">
      {rows.map((one) => (
        <li key={one.name.kanji + one.name.hiragana}>
          {one.name.kanji} {one.name.romaji}
        </li>
      ))}
    </ul>
  );
}
```

Vue:

```vue
<script setup lang="ts">
import { people } from "@johnmorrisdotca/nanori";
import { computed } from "vue";

const props = defineProps<{ seed: string }>();
const rows = computed(() => people({ count: 5, seed: props.seed, today: "2026-12-07" }));
</script>

<template>
  <ul id="people" lang="ja">
    <li v-for="one in rows" :key="one.name.kanji + one.name.hiragana">{{ one.name.kanji }} {{ one.name.romaji }}</li>
  </ul>
</template>
```

Svelte:

```svelte
<script lang="ts">
import { people } from "@johnmorrisdotca/nanori";

let { seed }: { seed: string } = $props();
const rows = $derived(people({ count: 5, seed, today: "2026-12-07" }));
</script>

<ul id="people" lang="ja">
  {#each rows as one (one.name.kanji + one.name.hiragana)}
    <li>{one.name.kanji} {one.name.romaji}</li>
  {/each}
</ul>
```

Angular:

```ts
import { Component, Input, type OnChanges, signal } from "@angular/core";
import { type Person, people } from "@johnmorrisdotca/nanori";

@Component({
  selector: "app-people-list",
  standalone: true,
  template: `
    <ul id="people" lang="ja">
      @for (one of rows(); track one.name.kanji + one.name.hiragana) {
        <li>{{ one.name.kanji }} {{ one.name.romaji }}</li>
      }
    </ul>
  `,
})
export class PeopleListComponent implements OnChanges {
  @Input() seed = "demo";
  readonly rows = signal<readonly Person[]>(this.make());

  ngOnChanges(): void {
    this.rows.set(this.make());
  }

  private make(): Person[] {
    return people({ count: 5, seed: this.seed, today: "2026-12-07" });
  }
}
```

All four are in [docs/guides/frameworks.md](docs/guides/frameworks.md), with server rendering for React.

### In an iframe

A site that cannot run script puts the embed page in an `<iframe>`; its address says which people to draw (`count`, `era`, `gender`, `kind`, `seed`, `lang`, `theme`).

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Nanori in an iframe</title>
  </head>
  <body>
    <iframe
      src="https://johnmorrisdotca.github.io/nanori/embed.html?count=3&era=showa&gender=female&seed=guide&lang=en"
      title="Three women of the Showa era"
      width="360"
      height="420"
      loading="lazy"
      style="border: 0"
    ></iframe>
  </body>
</html>
```

The demo's "Put it in your page" tab writes this, and the code for every way above, for the names you choose.

### TypeScript and Node

The types ship with the package (`Person`, `PersonOptions`, `Era` and the rest), and a wrong option is a compile error:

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

On Node 22 and later the same import runs as it is, and `require` works too.

```js
import { people } from "@johnmorrisdotca/nanori";

for (const one of people({ count: 3, seed: "demo", today: "2026-12-07" })) console.log(one.name.kanji, one.name.romaji);
```

## Examples

People for a test database:

```ts
import { people, toSQL } from "@johnmorrisdotca/nanori";

const seed = people({ count: 200, seed: "db-seed", today: "2026-12-07" });
const sql = toSQL(seed, { table: "users" }); // INSERT INTO users (family_kanji, given_kanji, family_kana, …) VALUES …
```

A Playwright or Storybook fixture that never changes:

```ts
import { person } from "@johnmorrisdotca/nanori";

export const customer = person({ seed: "checkout-test", gender: "female", today: "2026-12-07", datasetVersion: "645f128c2d5564c1" });
// fill the form with customer.family.kanji, customer.given.kanji, customer.family.katakana, customer.given.katakana
```

In place of faker's ja locale:

```ts
import { fakerPerson } from "@johnmorrisdotca/nanori";

const fake = fakerPerson({ seed: 42 });
fake.lastName();                  // "小林"
fake.firstName("female");         // "智恵"
fake.fullName({ sex: "male" });   // "上田 哲也"
```

Supply a `random` function in place of `seed` to share a caller-owned random sequence. `fakerPerson` and `personStream` expect each draw to be in `[0, 1)`.

Every way to write a name, and its readings:

```ts
import { waysToWrite, readingsOf } from "@johnmorrisdotca/nanori/full";

waysToWrite("Kiyoshi").map((s) => s.kanji); // ["清", "潔", "清志", "清司", "清史", "澄", …] (25), most common first
readingsOf("翔").map((s) => s.hiragana);     // ["しょう", "かける", "つばさ"]
readingsOf("中島").map((s) => s.hiragana);   // ["なかじま", "なかしま"]
```

Handling a name typed into a form:

```ts
import { splitName, splitNameCandidates, checkReading, checkGivenName, toKatakana, normalizeWidth, sortByReading } from "@johnmorrisdotca/nanori";

splitName("山田太郎");            // { family: "山田", given: "太郎", familyReading: "やまだ", givenReading: "たろう", confidence: 1 }
splitName("山田太郎", "やまだじろう"); // { family: "山田", given: "太郎", reading: "mismatch", confidence: 0.5 }: no reading is made up
splitNameCandidates("平松雄").abstention; // "ambiguous", with both plausible boundaries in candidates
checkReading("翔太", "しょうた"); // { verdict: "known", parts: [{ char: "翔", reading: "しょう" }, { char: "太", reading: "た" }] }
checkGivenName("髙子");           // { ok: false, problems: [{ char: "髙", reason: "not on the jōyō or jinmeiyō lists" }] }
toKatakana(normalizeWidth("ﾔﾏﾀﾞ")); // "ヤマダ"
sortByReading(rows, (r) => r.family.hiragana); // gojūon order
```

Hard real names for testing a form:

```ts
import { edgeCases } from "@johnmorrisdotca/nanori";

for (const { case: why, name } of edgeCases()) console.log(why, name.kanji, name.romaji);
// an old or variant kanji form (異体字) 齋藤 Saitō; a one-kanji family name 森 Mori; the repeat mark 々 佐々木 Sasaki; …
```

Formatting:

```ts
import { formatName, ruby, person } from "@johnmorrisdotca/nanori";

const p = person({ seed: 1, today: "2026-12-07" });
formatName(p, { part: "family", honorific: "san" }); // "前田さん"
formatName(p, { script: "romaji" });                  // "Kunihiko Maeda" (Western order for romaji and ascii)
formatName(p, { script: "passport" });                // "MAEDA KUNIHIKO" (family first, as on a passport; order: "western" to swap)
ruby(p.family);                                       // "<ruby>前<rt>まえ</rt>田<rt>だ</rt></ruby>"
```

The command line:

```sh
npx @johnmorrisdotca/nanori --count 20 --gender female --era showa --seed x
npx @johnmorrisdotca/nanori --count 1000 --format csv --seed fixtures --today 2026-12-07 > people.csv
npx @johnmorrisdotca/nanori ways Haruto --full
npx @johnmorrisdotca/nanori split 佐藤健太
```

## API

Every function takes one options object; every option is optional.

| Function | Gives |
|---|---|
| `person(options?)` | one `Person`: `family`, `given`, `gender`, `name` (each script), `birthDate`, `birthYear`, `age` |
| `people(options?)` | `count` people (10), unique by default, `femaleShare` (0.5) kept exactly |
| `personStream(options?)` | a function giving the next person on each call |
| `family(options?)` | `{ family, parents, children }` sharing one family name |
| `surname`, `surnames`, `givenName`, `givenNames` | names alone |
| `waysToWrite(reading)`, `readingsOf(written)` | spellings, most common first |
| `search(query)` | names by kanji, kana, romaji or meaning |
| `kanjiInfo(char)`, `kanjiList(char)` | meaning, strokes, list (`joyo`, `jinmeiyo`, `other`), name readings |
| `splitName(full, reading?)`, `splitNameCandidates(full, reading?)`, `checkReading(written, furigana)`, `checkGivenName(text)` | name handling |
| `formFixtures()` from `/fixtures` | optional bundles for rare kanji, kana widths, ambiguous readings and sort order |
| `toStandardForms`, `sameName` | old kanji forms (髙 → 高) |
| `edgeCases()` | hard real names for tests |
| `formatName`, `ruby`, `toRows`, `toCSV`, `toJSON`, `toSQL` | output |
| `toHiragana`, `toKatakana`, `toHalfWidthKatakana`, `normalizeWidth`, `normalizeKana`, `compareReadings`, `sortByReading` | kana |
| `toRomaji(kana, style)`, `fromRomaji`, `romajiKey` | romaji |
| `stats()` | counts |

`toRomaji` accepts `"modified-hepburn"` (macrons), `"hepburn-passport"`, `"kunrei"`, `"nihon-shiki"`, `"ascii"` and `"keyboard"` (typed readings such as `toukyou` for とうきょう). The earlier names `"hepburn"` and `"passport"` are aliases. See [Names in forms](docs/guides/names-in-forms.md#kana-and-romaji) for the spelling rules. `normalizeKana` gives the full-width hiragana used to match readings, including expanded repeat marks.

Options: `seed`, `gender` (`male`, `female`, `unisex`, `any`), `era` (`meiji`, `taisho`, `showa`, `heisei`, `reiwa`), `decade` (1950), `born` (`{ from, to }`, default 1950 to 2007), `rarity`, `region`, `length` (characters), `themes`, `widen` (default true: when the years asked for are thin in the data, take given names from the nearest decades; false to refuse), `today` (the date ages count to and no birth date passes: `"YYYY-MM-DD"`, or a `Date` read as the day it is in Japan, UTC+9, so it is the same on every machine; set it for output that never changes), `avoidFamous` (default true), `exclude` (written full names never to give). `people` adds `count`, `femaleShare` and `unique` (`true`, `"written"` or `false`). `gender` picks the given names: `"unisex"` gives names borne by both, and each person is still male or female, drawn by how the name's bearers are split; in `family()` it applies to the children.

Eras are exact (`ERAS`): Meiji 1868-10-23 to 1912-07-30, Taishō 1912-07-30 to 1926-12-25, Shōwa to 1989-01-07, Heisei 1989-01-08 to 2019-04-30, Reiwa from 2019-05-01 through `today`; a birth date always falls inside the era, decade or years asked for.

Name objects are shared and frozen: copy one before changing it. Errors are `RangeError`s that say what was wrong and what is allowed.

## Theming

The package draws nothing; the demo uses the family's stylesheet.

## Limits

- The counts are of notable people in Wikidata, not the whole population: there are more men than women and more people born 1920 to 1990. Family names follow the population well. **Given names after 2010 are thin, and no free-to-reuse source of recent names exists** (the yearly rankings forbid copying), so `era: "reiwa"` takes names from the 2000s, the nearest decades with enough people (the birth dates stay in the years asked for); `widen: false` refuses instead. [docs/coverage.md](docs/coverage.md) has the measurements.
- Pen and stage names are left out where Wikidata records the person's birth name or pseudonym; some remain where it does not.
- A name read as a whole (熟字訓 jukujikun: 明日香 Asuka, 長谷川 Hasegawa) has no per-kanji split; `parts[i].reading` is null and its furigana spans the whole name.
- Meanings are Unihan's short English glosses, in both languages.
- Ages count to today unless `today` is given, so output with a seed but no `today` changes age on birthdays.
- **How common** (`rarity`) means how many notable people in Wikidata carry a name, not a census: close for family names, rougher for given names, and thinnest after 2000.
- **`widen: false`** promises names with counted bearers in the decades the years touch, not on the exact days: the counts are by decade. Without it, Reiwa takes the 2000s' names.
- **Romaji and boundaries.** Name spellings join long vowels only inside one kanji's reading. A reading given as one string cannot show where the kanji meet, so `toRomaji("まつうら", "passport")` is `MATSURA` while `toRomaji(["まつ", "うら"], "passport")` (松浦) is `MATSUURA`; names from the data carry their split and are right.
- **Famous names.** The check covers living people in the source with Wikipedia articles in 12 or more languages whose full name the data can make: 3,071 names for the main import and 2,142 more for `/full`, stored as hashes, not names. It compares written names, so another reading does not slip through. Someone less famous (articles in one or two languages) or missing from Wikidata is not covered, which keeps the main import small; `exclude` is there for those.
- **Readings and the law.** Since 26 May 2025 the family register (戸籍 koseki) records a reading, which must be one generally accepted for the name's characters. `checkReading` says "unlikely" for a reading its data does not support; that is a prompt to ask the person, not a legal ruling.

## Accessibility

The demo's choices are buttons in rows with pressed states, its tabs are tabs, and results update in a live region. Ruby furigana are real `<ruby>` elements.

## Browser and runtime support

Node 22 and later (ESM and `require`), and every browser that runs ES2022.

## Languages

The demo is in English and Japanese; every Japanese string is listed beside its English in [docs/strings-ja.md](docs/strings-ja.md). Names are Japanese with romaji.

## Roadmap

- Given names after 2010, if the owners of a yearly ranking give permission.

## Architecture

`scripts/fetch-sources.mjs` downloads the raw sources outside the repository; `scripts/build-data.mjs` turns them into text tables in `src/data/`; `src/nanori.ts` reads a table on first use and picks by weight with a seeded generator. [docs/design.md](docs/design.md) says why.

## The name

名乗り (nanori) is "giving one's name", and nanori are the kanji readings used only in names, which is what this package is full of.

## Where it comes from, and where it is used

Names from Wikidata (CC0); kanji meanings, strokes and lists from Unihan; the opt-in dictionary from JMnedict. Every source and what was taken is in [NOTICE.md](NOTICE.md) and [docs/provenance.md](docs/provenance.md).

### The family

<!-- family:start (made by kazoku-family-readme from @johnmorrisdotca/kazoku-ui/family-template; change that, not this) -->
Nanori is one of forty-three packages, each made for the same site, each at
[github.com/johnmorrisdotca](https://github.com/johnmorrisdotca) or [github.com/spxis](https://github.com/spxis). The code of every one is MIT.

**Games — board**

- [Domino](https://github.com/johnmorrisdotca/domino) (ドミノ): dominoes and Mexican Train. [Demo](https://johnmorrisdotca.github.io/domino/).
- [Gunjin](https://github.com/johnmorrisdotca/gunjin) (軍人): five hidden-rank strategy games with pass-the-device play. [Demo](https://johnmorrisdotca.github.io/gunjin/).
- [Narabe](https://github.com/johnmorrisdotca/narabe) (並べ): one rules engine for abstract board games, from gomoku and Reversi to Go and checkers. [Demo](https://johnmorrisdotca.github.io/narabe/).
- [Sugoroku](https://github.com/johnmorrisdotca/sugoroku) (双六): backgammon and its variants, with the doubling cube and match play. [Demo](https://johnmorrisdotca.github.io/sugoroku/).
- [Tenka](https://github.com/johnmorrisdotca/tenka) (天下): world conquest for two to six, on a map of the real world. [Demo](https://johnmorrisdotca.github.io/tenka/).

**Games — cards & tiles**

- [Fuda Cards](https://github.com/johnmorrisdotca/fuda-cards) (札): collectible card frames with a true thickness, foil, stacks, wear and a binder, as two web components. [Demo](https://johnmorrisdotca.github.io/fuda-cards/).
- [Hitotsu](https://github.com/johnmorrisdotca/hitotsu) (一つ): a colour-card shedding game for two to eight, with the house rules people play. [Demo](https://johnmorrisdotca.github.io/hitotsu/).
- [Jarajara](https://github.com/johnmorrisdotca/jarajara) (ジャラジャラ): mahjong tiles drawn as SVG, stacked layouts, and the matching solitaire Awase. [Demo](https://johnmorrisdotca.github.io/jarajara/).
- [Kumimoji](https://github.com/johnmorrisdotca/kumimoji) (組み文字): a crossword tile race, in English and Japanese kana. [Demo](https://johnmorrisdotca.github.io/kumimoji/).
- [Toranpu](https://github.com/johnmorrisdotca/toranpu) (トランプ): a deck of playing cards, card games with computer players, and solitaires. [Demo](https://johnmorrisdotca.github.io/toranpu/).

**Games — puzzles**

- [Houseki](https://github.com/johnmorrisdotca/houseki) (宝石): gem and stone matching puzzles: falling triplets, stone collapse, colour chains and gem swap. [Demo](https://johnmorrisdotca.github.io/houseki/).
- [Jirai](https://github.com/johnmorrisdotca/jirai) (地雷): minesweeper on shaped grids with verified no-guess boards. [Demo](https://johnmorrisdotca.github.io/jirai/).
- [Karakuri](https://github.com/johnmorrisdotca/karakuri) (からくり): eight hyper-casual puzzle games, some of them physics: draw a shield, pull pins, cut ropes, slide blocks, pour tubes. [Demo](https://johnmorrisdotca.github.io/karakuri/).
- [Kazu](https://github.com/johnmorrisdotca/kazu) (数): grid number puzzles: Sudoku and its variants, Futoshiki and Skyscrapers. [Demo](https://johnmorrisdotca.github.io/kazu/).
- [Kyuubu](https://github.com/johnmorrisdotca/kyuubu) (キューブ): a turning cube for the browser, 2×2 to 7×7, with record solves to replay. [Demo](https://johnmorrisdotca.github.io/kyuubu/).
- [Meikyuu](https://github.com/johnmorrisdotca/meikyuu) (迷宮): mazes on squares, hexagons, triangles and circles, made from a seed and drawn through with a finger or the mouse. [Demo](https://johnmorrisdotca.github.io/meikyuu/).
- [Suido](https://github.com/johnmorrisdotca/suido) (水道): a pipe puzzle: turn the pieces until the water reaches every drain. [Demo](https://johnmorrisdotca.github.io/suido/).
- [Tobiishi](https://github.com/johnmorrisdotca/tobiishi) (飛び石): peg solitaire with nine boards and seeded solvable challenges. [Demo](https://johnmorrisdotca.github.io/tobiishi/).
- [Tsunagi](https://github.com/johnmorrisdotca/tsunagi) (繋ぎ): a line-joining logic puzzle whose every level has exactly one answer. [Demo](https://johnmorrisdotca.github.io/tsunagi/).

**Games — dice & random**

- [Korokoro](https://github.com/johnmorrisdotca/korokoro) (コロコロ): dice, with notation, exact odds, real sounds and the dice of many games. [Demo](https://johnmorrisdotca.github.io/korokoro/).
- [Tane](https://github.com/johnmorrisdotca/tane) (種): seeded random numbers and daily seeds, the same in every browser and on every server. [Demo](https://johnmorrisdotca.github.io/tane/).

**Language**

- [Bushu](https://github.com/johnmorrisdotca/bushu) (部首): find a kanji by the parts it is made of. [Demo](https://johnmorrisdotca.github.io/bushu/).
- [Hikidashi](https://github.com/johnmorrisdotca/hikidashi) (引き出し): a drawer of small Japanese text tools: era dates, kanji numerals, readings and sentence difficulty. [Demo](https://johnmorrisdotca.github.io/hikidashi/).
- [Jisho](https://github.com/johnmorrisdotca/jisho) (辞書): words of Japanese looked up by reading or written form, and the grades, JLPT levels, readings and look-alike pairs of 2,999 kanji. [Demo](https://johnmorrisdotca.github.io/jisho/).
- [Kotoba](https://github.com/johnmorrisdotca/kotoba) (言葉): word lists and word-game rules in English, French, German and Japanese. [Demo](https://johnmorrisdotca.github.io/kotoba/).
- [Nanori](https://github.com/johnmorrisdotca/nanori) (名乗り): Japanese names for test data, weighted by real frequency. [Demo](https://johnmorrisdotca.github.io/nanori/).

**Space Program X**

- [Chikyu Earth](https://github.com/johnmorrisdotca/chikyu-earth) (地球): a line-drawn globe that turns at the Earth's own rate, with an optional realistic Earth from space and markers for any place. [Demo](https://johnmorrisdotca.github.io/chikyu-earth/).
- [Hoshi Stars](https://github.com/johnmorrisdotca/hoshi-stars) (星): the stars you can see without a telescope, with names, colours and distances, the constellations with their lines and boundaries, and the Messier objects, drawn on any of seven sky maps. [Demo](https://johnmorrisdotca.github.io/hoshi-stars/).
- [Uchusen Rockets](https://github.com/johnmorrisdotca/uchusen-rockets) (宇宙船): rockets drawn from sourced sizes, as line drawings and 3D views you can take apart and turn, with a check that a rocket really goes together. [Demo](https://johnmorrisdotca.github.io/uchusen-rockets/).
- [Wakusei Planets](https://github.com/johnmorrisdotca/wakusei-planets) (惑星): the Sun, the planets and their moons, as line drawings, shaded drawings and painted surface maps, with their real sizes, tilt and rotation. [Demo](https://johnmorrisdotca.github.io/wakusei-planets/).

**Geography & data**

- [address-plus](https://github.com/johnmorrisdotca/address-plus) (アドレスプラス): parse and format addresses in the United States, Canada, Japan, Australia, France, Germany and the United Kingdom. [Demo](https://johnmorrisdotca.github.io/address-plus/).
- [Chizu](https://github.com/johnmorrisdotca/chizu) (地図): maps of the world and of countries' regions, in English and Japanese, with a quiz and callouts. [Demo](https://johnmorrisdotca.github.io/chizu/).
- [Hako Devices](https://github.com/johnmorrisdotca/hako-devices) (箱): line drawings and 3D views of computers, phones, consoles and NAS boxes, from published sizes. [Demo](https://johnmorrisdotca.github.io/hako-devices/).
- [Hata](https://github.com/johnmorrisdotca/hata) (旗): country and regional flags as SVG, at their true proportions and keyed by ISO code. [Demo](https://johnmorrisdotca.github.io/hata/).
- [Koyomi Calendars](https://github.com/johnmorrisdotca/koyomi-calendars) (暦): calendar-page icons and whole months as SVG, in light and dark, with page-turning from one day to the next. [Demo](https://johnmorrisdotca.github.io/koyomi-calendars/).
- [Kuni](https://github.com/johnmorrisdotca/kuni) (国): countries and their regions, with ISO codes and names in English and Japanese. [Demo](https://johnmorrisdotca.github.io/kuni/).

**Sports**

- [Dougu Sports](https://github.com/johnmorrisdotca/dougu-sports) (道具): sports emblems as SVG: trophies, medals, crests, and the ball and gear of every sport, with optional 3D turning. [Demo](https://johnmorrisdotca.github.io/dougu-sports/).
- [Kyogijo Stadiums](https://github.com/johnmorrisdotca/kyogijo-stadiums) (競技場): sports fields, rinks, courts and ballparks drawn to scale as SVG, with each team and the score on them. [Demo](https://johnmorrisdotca.github.io/kyogijo-stadiums/).
- [Meigen Sports](https://github.com/johnmorrisdotca/meigen-sports) (名言): sports quotations and on-this-day history. [Demo](https://johnmorrisdotca.github.io/meigen-sports/).
- [Senshu Jerseys](https://github.com/johnmorrisdotca/senshu-jerseys) (選手): sports jerseys, sweaters, kits, caps, helmets and retired-number banners as SVG, front and back, with optional 2.5D turning. [Demo](https://johnmorrisdotca.github.io/senshu-jerseys/).
- [Taisen Brackets](https://github.com/johnmorrisdotca/taisen-brackets) (対戦): a sport-agnostic tournament bracket, drawn as SVG, from a list of ties. [Demo](https://johnmorrisdotca.github.io/taisen-brackets/).

**Emblems & heraldry**

- [Kamon Crests](https://github.com/johnmorrisdotca/kamon-crests) (家紋): Japanese family crests as SVG drawn from their construction, searchable by their parts, with a construction animation. [Demo](https://johnmorrisdotca.github.io/kamon-crests/).

**Developer tools**

- [REST in Pieces](https://github.com/spxis/rest-in-pieces) (レスト・イン・ピーシーズ): seeded test data and REST APIs for frontend development, with latency and error drills. [Demo](https://spxis.github.io/rest-in-pieces/).


**This package is Nanori.** The demos of all forty-three share one header and footer, so each links the rest.
<!-- family:end -->

## Development

```sh
pnpm install
pnpm check          # lint, types, tests, build, the packed package, size budgets
pnpm dev            # the demo on http://127.0.0.1:8425/
pnpm test:demo      # the demo in a browser, on port 8426
pnpm test:usage     # every example in examples/, built or opened as npm packs the package
pnpm docs:check     # every example in the docs, type-checked and run
pnpm refresh        # by hand, never on a timer: fetch the sources into ~/Projects/backups/nanori/<day>-sources, rebuild the data, run the quality checks, show the diff
pnpm screenshots    # take this README's pictures again, on port 8427
```

## Contributing

Every name must come from a named real-name source; never join kanji to make one. See [AGENTS.md](AGENTS.md).

## Changes

See [CHANGELOG.md](CHANGELOG.md).

## Licence

The code is MIT ([LICENSE](LICENSE)). The data keeps its sources' licences: names CC0 1.0 (Wikidata); kanji meanings and lists Unicode License v3 (Unihan); the `/jmnedict` entry CC BY-SA 4.0, JMnedict being the property of the Electronic Dictionary Research and Development Group, used under the Group's licence (https://www.edrdg.org/edrdg/licence.html). Show `JMNEDICT_CREDIT` wherever you show names from `/jmnedict`. As the Group's licence asks, the package carries copies of its licence and the JMnedict documentation in [LICENSES/EDRDG/](LICENSES/EDRDG). Details in [NOTICE.md](NOTICE.md).
