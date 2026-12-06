---
title: "出力：テキスト、ルビ、CSV、JSON、SQL、コマンドライン"
section: how-to
order: 4
description: "名前を、順番、文字の種類、敬称を指定して書き出し、ふりがなをルビにし、CSV、JSON、SQL、コマンドラインで出力します。"
---

## 名前をテキストにする

`formatName` は、人の名前（`{ family, given }` を持つオブジェクトなら何でも）を、指定した順番、文字の種類、敬称で書きます。

```ts
import { formatName, person } from "@johnmorrisdotca/nanori";

const p = person({ seed: "demo", today: "2026-12-07" });
console.log(formatName(p));
console.log(formatName(p, { script: "romaji" }));
console.log(formatName(p, { script: "katakana", separator: "　" }));
console.log(formatName(p, { part: "family", honorific: "san" }));
console.log(formatName(p, { script: "romaji", part: "given", honorific: "san" }));
```

`script` は `"kanji"`（初期値）、`"hiragana"`、`"katakana"`、`"halfWidthKatakana"`、`"romaji"`、`"ascii"`、`"passport"` のどれかです。`order` は、指定しなければ、日本語の文字と `"passport"` では `"japanese"`（名字が先。パスポートと `name.passport` の書き方と同じ）、`"romaji"` と `"ascii"` では `"western"`（下の名前が先）になります。`honorific` は `"san"`（さん）、`"sama"`（様）、`"kun"`（君）、`"chan"`（ちゃん）、`"sensei"`（先生）、`"senpai"`（先輩）、`"dono"`（殿）のどれかです。`part` を指定すると、人を呼ぶときのように、名字だけ、または下の名前だけになります。`separator` は二つの名前の間に入れる文字で、`"　"` は全角スペース、`""` は何も入れません。

## ふりがなをルビにする

`ruby` は、漢字ごとの読みが分かっているときは、漢字一字ずつに読みを付けたHTMLを返します。分からないとき（明日香のように全体で読む名前）は、名前全体に読みを付けます。かなにはルビを付けず、どの文字もエスケープされます。

```ts
import { person, ruby } from "@johnmorrisdotca/nanori";

const p = person({ seed: "demo", today: "2026-12-07" });
console.log(ruby(p.family));
console.log(ruby(p, { kana: "katakana", separator: "　" }));
```

## CSV、JSON、SQL

`toRows` がフラットな行（入れ子のない行）を作り、`toCSV`、`toJSON`、`toSQL` がそれを書き出します。`_kana` の列はカタカナです（フォームがフリガナを求めるため）。列は `family_kanji`、`given_kanji`、`family_kana`、`given_kana`、`family_hiragana`、`given_hiragana`、`family_romaji`、`given_romaji`、`family_ascii`、`given_ascii`、`family_passport`、`given_passport`、`gender`、`birth_date`、`age` です。`columns` で、出す列と順番を選べます。

```ts
import { people, toCSV, toJSON, toSQL } from "@johnmorrisdotca/nanori";

const rows = people({ count: 2, seed: "export", today: "2026-12-07" });
const columns = ["family_kanji", "given_kanji", "family_kana", "birth_date"] as const;
console.log(toCSV(rows, { columns: [...columns] }));
console.log(toSQL(rows, { table: "users", columns: [...columns] }));
console.log(toJSON(rows, { indent: 0 }).slice(0, 60));
```

CSVはUTF-8で、改行はCRLFです。Excelは、先頭にBOM（バイトオーダーマーク）があるUTF-8を正しく開くので、テキストの前に `"﻿"` を付けてください（デモのダウンロードも付けています）。`toSQL` は、引用符つきの標準的な `INSERT` 文を1つ出力します。テーブル名は、英字、数字、アンダースコア、ドットだけのふつうのSQL名でなければ `RangeError` になります。`toJSON` は行を書き、`full: true` なら人のオブジェクト全体を書きます。

## コマンドライン

パッケージはコマンドとしても使えます。何もインストールせずに実行できます。

```sh
npx @johnmorrisdotca/nanori --count 20 --gender female --era showa --seed x
npx @johnmorrisdotca/nanori --count 1000 --format csv > people.csv
npx @johnmorrisdotca/nanori ways Haruto --full
npx @johnmorrisdotca/nanori split 佐藤健太
npx @johnmorrisdotca/nanori romaji じゅんいち
```

オプションは `--count`、`--gender`、`--era`、`--decade`、`--rarity`、`--region`、`--seed`、`--today`（年齢を計算する日。`--seed` も指定して、バージョンも同じなら、毎回同じ結果になります）、`--unique-written`、`--allow-famous`、`--format`（`table`、`csv`、`json`、`sql`）、`--full`（よくある名前だけでなく、すべての名前を使う）です。コマンドは `ways <読み>`、`readings <漢字の名前>`、`split <フルネーム>`、`romaji <かな>`、`edge`、`stats` です。`nanori --help` で一覧が出ます。表には、名前ごとにカタカナ、ローマ字、性別、生年月日、年齢が出ます。
