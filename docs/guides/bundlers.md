---
title: "Vite and webpack"
section: how-to
order: 9
description: "Use the package in a Vite or webpack project, and what the build holds."
---

The package is ES modules with types and no dependency. Install it, import it, and there is nothing to configure.

```sh
npm install @johnmorrisdotca/nanori
```

The package has no side effects, so a bundler drops what a page does not import. The main import is about 321 KB minified (132 KB gzipped) with the data in it. `toRomaji` alone is about 6 KB. Import `@johnmorrisdotca/nanori/full` or `/jmnedict` only where a page needs every name or the dictionary. The bundles are 1.2 MB and 4 MB respectively, and a dynamic `import()` keeps them out of the first load.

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

Vite may warn that a chunk is larger than 500 kB. That is the name data, and it is loaded once, from the cache after the first visit.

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

webpack 5 reads the package's `exports`, so the `/full`, `/kana` and `/romaji` entries work the same way.
