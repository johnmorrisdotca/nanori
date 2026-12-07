---
title: "TypeScriptとNode"
section: how-to
order: 11
description: "パッケージの型を使い、サーバーやスクリプトのNodeで人を作ります。"
---

パッケージには型が付いていて、Node 22以降と、現在のどのブラウザでも動きます。ESモジュールですが、Node 22.12以降なら `require()` でも読み込めます。

## 型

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

`Era`、`Person`、`PersonOptions` などの型が、関数に渡すものと返すものを表します。型はどれも、メインのエントリと `/full` からエクスポートされています。存在しない元号は、実行時ではなく、型のエラーとして事前に分かります。最後の関数がその例で、呼び出しの前の行の `@ts-expect-error` は、このエラーが出ることをTypeScriptに伝えるものです。`"moduleResolution"` を `"bundler"`、`"node16"`、`"nodenext"` にすれば、どのエントリポイントでも型が使えます。

## Nodeで

```js
import { people } from "@johnmorrisdotca/nanori";

for (const one of people({ count: 3, seed: "demo", today: "2026-12-07" })) console.log(one.name.kanji, one.name.romaji);
```

Node 22.12以降のCommonJSからは、`const { people } = require("@johnmorrisdotca/nanori");` でも使えます。パッケージは `nanori` というコマンドでもあります。何ができるかは [出力](output.md) にあります。

## テスト用のデータ

ロックファイルでパッケージのバージョンを固定し、再生成にも同じエントリポイントを使います。シード値、日付、データセットの識別子、その他のオプションを一緒に保存してください。レシピを作るときに `DATASET_VERSION` の値を書き写します。インストール済みのデータと一致しない場合は `RangeError` が発生します。

```ts
import { DATASET_VERSION, people, toSQL, type PeopleOptions } from "@johnmorrisdotca/nanori";

// 初回にJSONを保存し、再生成には保存した内容を読み込みます。
const saved = JSON.stringify({ count: 20, seed: "users-fixture", today: "2026-12-07", datasetVersion: DATASET_VERSION });
export const users = people(JSON.parse(saved) as PeopleOptions);
export const seedSql = toSQL(users, { table: "users", columns: ["family_kanji", "given_kanji", "family_kana", "given_kana", "birth_date"] });
console.log(users.length, seedSql.split("\n").length);
```

## 使い方のテストを自分で動かす

このリポジトリの `pnpm test:usage` は、パッケージをnpmと同じ方法でパッケージ化し、`examples/` の各ファイルのとなりにインストールして、ビルドまたは実行します。対象は、Node、TypeScript、Vite、webpack、React（サーバーでの描画も）、Vue、Svelte、Angularです。二つのCDNページとiframeのページは、ブラウザで開きます。このガイドには、これらのファイルが一字も変えずに載っています。
