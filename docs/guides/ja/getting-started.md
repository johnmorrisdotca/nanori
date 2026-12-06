---
title: "はじめに"
section: tutorial
order: 1
description: "パッケージを入れ、人を一人、また大勢作り、シード値で同じ人を出し、実在の日本人名を扱う関数を試します。"
---

## インストール

```sh
npm install @johnmorrisdotca/nanori
```

依存パッケージはありません。ESモジュールで、型も付いています。Node 22以降と、ES2022に対応したすべてのブラウザで使えます。

## 人を一人作る

`person` は、実在の名字と下の名前を、実際の人が持つ割合に合わせて選び、フォームが求めるあらゆる表記で名前を返します。

```ts
import { person } from "@johnmorrisdotca/nanori";

const p = person({ seed: "demo", today: "2026-12-07" });
console.log(p.name.kanji);
console.log(p.name.katakana);
console.log(p.name.romaji);
console.log(p.birthYear, p.age, p.gender);
```

漢字、ひらがな、カタカナ（フォームで求められる「フリガナ」）、半角カタカナ、長音記号つきのヘボン式ローマ字（`Nagano Takako`）、記号なしのASCII、パスポート式（`NAGANO TAKAKO`）がそろっています。名前の漢字一字ごとの読みと英語の意味も、`p.family.parts` と `p.given.parts` にあります。

## 同じ人を出し続ける

`seed`（シード値）を指定すると、どのマシンでもどのブラウザでも同じ人が出ます。`today` は年齢を数える日付を固定します。両方を指定すれば、テストやスクリーンショットはいつも同じになります。

```ts
import { people } from "@johnmorrisdotca/nanori";

const rows = people({ count: 3, seed: "fixtures", today: "2026-12-07" });
console.log(rows.map((p) => `${p.name.kanji} ${p.name.romaji}`));
```

シード値がないと、呼ぶたびに別の人が出ます。`today` を省くと、年齢は今日の日付で計算されるので、シード値つきの人でも誕生日が来れば1歳増えます。

## どんな人かを選ぶ

どの生成関数も同じオプションを受け取ります。昭和生まれで、名字が沖縄に多い女性を作る例です。

```ts
import { people } from "@johnmorrisdotca/nanori";

const rows = people({ count: 3, seed: "okinawa", gender: "female", era: "showa", region: "okinawa", today: "2026-12-07" });
console.log(rows.map((p) => `${p.name.kanji} ${p.birthYear}`));
```

オプションの一覧は [人と家族](people-and-families.md) にあります。

## 名前を扱う関数

入力された名前を扱うアプリに必要な関数も、同じパッケージに入っています。フルネームの分割、ふりがなの確認、かなとローマ字の変換、読み順の並べ替えです。[フォームの名前](names-in-forms.md) で一つずつ説明します。

```ts
import { splitName, toKatakana } from "@johnmorrisdotca/nanori";

console.log(splitName("山田太郎")?.family, toKatakana("やまだ"));
```

## エントリポイント

メインのエントリには、よくある名字2,000件（数えた人の81%）と、下の名前3,024件が入っていて、サイズは小さめです。`@johnmorrisdotca/nanori/full` には、元データにあるすべての名前（名字9,240件、下の名前14,625件）が入っていて、読み込むサイズが大きくなります。`@johnmorrisdotca/nanori/jmnedict` は名前の辞書で、引くためのものです。ここから名前を作ることはできません。`/kana` と `/romaji` は変換だけで、数キロバイトです。それぞれの出どころは [名前の出どころとライセンス](data-and-licences.md) にあります。

ターミナルからは、何もインストールせずに使えます。

```sh
npx @johnmorrisdotca/nanori --count 5 --seed demo
```

## 次に読むもの

- [人と家族](people-and-families.md)：元号、性別、珍しさ、地域、テーマ、2010年以降生まれの限界。
- [フォームの名前](names-in-forms.md)：分割、確認、変換、並べ替え。
- [出力](output.md)：書式、CSV、JSON、SQL、コマンドライン。
- [React、Vue、Svelte、Angular](frameworks.md)、[ふつうのページとCDN](html-and-cdn.md)、[ViteとWebpack](bundlers.md)、[iframe](embed-in-an-iframe.md)。
