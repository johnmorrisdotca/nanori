---
title: "Viteとwebpack"
section: how-to
order: 9
description: "Viteやwebpackのプロジェクトでパッケージを使う方法と、ビルドに含まれるもの。"
---

パッケージは、型つきのESモジュールで、依存パッケージはありません。インストールしてインポートするだけで、設定は要りません。

```sh
npm install @johnmorrisdotca/nanori
```

パッケージには副作用がないので、バンドラーは、ページがインポートしないものを省きます。メインのエントリは、データ込みでミニファイ後で約321 KB（gzipで132 KB）です。`toRomaji` だけなら約6 KBです。`@johnmorrisdotca/nanori/full` や `/jmnedict` は、ページがすべての名前や辞書を必要とするときだけインポートしてください。それぞれ1.2 MBと4 MBなので、動的な `import()` にすると、最初の読み込みに入りません。

## Vite

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Nanori with Vite</title>
  </head>
  <body>
    <ul id="people" lang="ja"></ul>
    <script type="module" src="./main.ts"></script>
  </body>
</html>
```

```ts no-check
import { people } from "@johnmorrisdotca/nanori";

const items = people({ count: 5, seed: "demo", today: "2026-12-07" }).map((one) =>
  Object.assign(document.createElement("li"), { textContent: `${one.name.kanji} ${one.name.romaji}` }),
);
document.querySelector("#people")!.replaceChildren(...items);
```

Viteが「500 kBより大きいチャンクがある」と警告することがあります。これは名前のデータによるもので、一度読み込まれれば、二度目からはキャッシュから使われます。

## webpack

```js no-check
import { fileURLToPath } from "node:url";

export default {
  mode: "production",
  entry: "./src/index.js",
  output: { path: fileURLToPath(new URL("./dist", import.meta.url)), filename: "main.js" },
};
```

```js no-check
import { people } from "@johnmorrisdotca/nanori";

const list = document.createElement("ul");
list.id = "people";
list.lang = "ja";
for (const one of people({ count: 5, seed: "demo", today: "2026-12-07" })) {
  const item = document.createElement("li");
  item.textContent = `${one.name.kanji} ${one.name.romaji}`;
  list.append(item);
}
document.body.append(list);
```

webpack 5は、パッケージの `exports` を読むので、`/full`、`/kana`、`/romaji` のエントリも同じように使えます。
