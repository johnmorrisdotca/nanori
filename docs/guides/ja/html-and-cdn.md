---
title: "ふつうのページとCDN"
section: how-to
order: 8
description: "ビルドなしのページで、jsDelivrやunpkgから人を作り、かなとローマ字を変換します。"
---

バンドラーがないページでも、CDNからパッケージのESモジュールを直接インポートできます。jsDelivrとunpkgは、どちらもnpmパッケージのファイルをそのまま配信します。下のURLは、どれもパッケージの `dist` フォルダーにあるファイルです。

## jsDelivrから人を作る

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

`people` は同期の関数なので、モジュールが読み込まれたらすぐ、一覧がページに出ます。ブラウザは `index.js` と、そのとなりにあるインポート先のファイルを取得します。圧縮前で合わせて約300 KBです。名前のテキストは `textContent` で入れていて、HTMLとしては入れません。

## unpkgから、かなとローマ字を変換する

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>The kana and romaji converters from unpkg</title>
  </head>
  <body>
    <p id="converted" lang="ja"></p>
    <script type="module">
      import { toHalfWidthKatakana, toKatakana } from "https://unpkg.com/@johnmorrisdotca/nanori/dist/kana.js";
      import { capitalize, toRomaji } from "https://unpkg.com/@johnmorrisdotca/nanori/dist/romaji.js";

      const reading = "やまだ たろう";
      const romaji = reading.split(" ").map((word) => capitalize(toRomaji(word))).join(" ");
      document.querySelector("#converted").textContent = `${toKatakana(reading)} ${toHalfWidthKatakana(reading)} ${romaji}`;
    </script>
  </body>
</html>
```

変換の関数は、`kana.js` と `romaji.js` という独立したモジュールで、どちらも数キロバイトです。このページはそれ以外を読み込みません。読みをカタカナ、半角カタカナ、ヘボン式ローマ字にするだけのページには、これで十分です。

## バージョンを固定する

バージョンを指定しないURLは、いつも最新版になります。内容を変えたくないページでは、URLにバージョンを入れてください。`https://cdn.jsdelivr.net/npm/@johnmorrisdotca/nanori@0.1.0/dist/index.js` のようにします。シード値と `today` があれば、同じバージョンは同じ人を出します。
