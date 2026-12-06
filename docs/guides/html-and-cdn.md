---
title: "A plain page and a CDN"
section: how-to
order: 8
description: "Make people on a page with no build step, from jsDelivr or unpkg, and convert kana and romaji from a CDN."
---

A page with no bundler can import the package's ES modules straight from a CDN. jsDelivr and unpkg both serve the files of the npm package as they are, so every address below is a file in the package's `dist` folder.

## Make people, from jsDelivr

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

`people` is synchronous, so the list is on the page as soon as the module has loaded. The browser fetches `index.js` and the files it imports, which sit beside it, about 300 KB in all before compression. The text of a name is set with `textContent`, never as HTML.

## Convert kana and romaji, from unpkg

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

The converters are modules of their own, `kana.js` and `romaji.js`, a few kilobytes each, and this page loads nothing else. Use them when a page only needs to turn a reading into katakana, half-width katakana or Hepburn romaji.

## Pin the version

An address without a version always gives the newest. For a page that must not change, put the version in it: `https://cdn.jsdelivr.net/npm/@johnmorrisdotca/nanori@0.1.0/dist/index.js`. With a seed and `today`, the same version gives the same people.
