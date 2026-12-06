---
title: "Output: text, ruby, CSV, JSON, SQL and the command line"
section: how-to
order: 4
description: "Write a name in the order, script and title you need, as ruby furigana, and write people as CSV, JSON or SQL, or from the command line."
---

## A name as text

`formatName` writes a person's name (or any `{ family, given }`) in the order, the script and with the title you ask for.

```ts
import { formatName, person } from "@johnmorrisdotca/nanori";

const p = person({ seed: "demo", today: "2026-12-07" });
console.log(formatName(p));
console.log(formatName(p, { script: "romaji" }));
console.log(formatName(p, { script: "katakana", separator: "　" }));
console.log(formatName(p, { part: "family", honorific: "san" }));
console.log(formatName(p, { script: "romaji", part: "given", honorific: "san" }));
```

`script` is `"kanji"` (the default), `"hiragana"`, `"katakana"`, `"halfWidthKatakana"`, `"romaji"`, `"ascii"` or `"passport"`. `order` is `"japanese"` (family name first) for the Japanese scripts and for `"passport"`, as a passport and `name.passport` write it, and `"western"` (given name first) for `"romaji"` and `"ascii"`, unless you say. `honorific` is `"san"` (さん), `"sama"` (様), `"kun"` (君), `"chan"` (ちゃん), `"sensei"` (先生), `"senpai"` (先輩) or `"dono"` (殿); `part` limits the text to the family name or the given name, as people are addressed. `separator` goes between the names: `"　"` is the full-width space, `""` is none.

## Furigana as ruby

`ruby` writes HTML in which each kanji is over its own reading when the split is known, and the whole reading is over the whole name when it is not (明日香 is read as a whole). Kana are left bare and every character is escaped.

```ts
import { person, ruby } from "@johnmorrisdotca/nanori";

const p = person({ seed: "demo", today: "2026-12-07" });
console.log(ruby(p.family));
console.log(ruby(p, { kana: "katakana", separator: "　" }));
```

## CSV, JSON and SQL

`toRows` makes flat rows, and `toCSV`, `toJSON` and `toSQL` write them. The `_kana` columns are katakana, as forms ask for フリガナ; the columns are `family_kanji`, `given_kanji`, `family_kana`, `given_kana`, `family_hiragana`, `given_hiragana`, `family_romaji`, `given_romaji`, `family_ascii`, `given_ascii`, `family_passport`, `given_passport`, `gender`, `birth_date` and `age`. `columns` picks and orders them.

```ts
import { people, toCSV, toJSON, toSQL } from "@johnmorrisdotca/nanori";

const rows = people({ count: 2, seed: "export", today: "2026-12-07" });
const columns = ["family_kanji", "given_kanji", "family_kana", "birth_date"] as const;
console.log(toCSV(rows, { columns: [...columns] }));
console.log(toSQL(rows, { table: "users", columns: [...columns] }));
console.log(toJSON(rows, { indent: 0 }).slice(0, 60));
```

The CSV is UTF-8 with CRLF line ends. Excel opens a UTF-8 file correctly when it begins with a byte order mark: put `"﻿"` before the text (the demo's download does). `toSQL` writes one `INSERT` with standard quoting, and the table must be a plain SQL name (letters, digits, underscore and dots) or it is a `RangeError`. `toJSON` writes the rows, or the whole objects with `full: true`.

## The command line

The package is also a command. With nothing installed:

```sh
npx @johnmorrisdotca/nanori --count 20 --gender female --era showa --seed x
npx @johnmorrisdotca/nanori --count 1000 --format csv > people.csv
npx @johnmorrisdotca/nanori ways Haruto --full
npx @johnmorrisdotca/nanori split 佐藤健太
npx @johnmorrisdotca/nanori romaji じゅんいち
```

The options are `--count`, `--gender`, `--era`, `--decade`, `--rarity`, `--region`, `--seed`, `--today` (the day ages count to; with `--seed` and the same version, the same output every time), `--unique-written`, `--allow-famous`, `--format` (`table`, `csv`, `json` or `sql`) and `--full` (every name, not only the common ones). The commands are `ways <reading>`, `readings <written>`, `split <full name>`, `romaji <kana>`, `edge` and `stats`. `nanori --help` lists them. The table puts each name with its katakana, romaji, gender, birth date and age.
