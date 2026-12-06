---
title: "Embed it with an iframe"
section: how-to
order: 12
description: "Put generated people in any page with one iframe and no script."
---

The demo site has a page made to be framed, `embed.html`. It draws what its address says and fetches nothing but its own files, so it needs no script, no build and no package on your side. The demo's "Put it in your page" is the family's embed panel: choose the era, the gender and how many, and it writes the iframe below and the same call for plain HTML, an ES module, React, Vue, Angular and Svelte, with the embed page itself beside the code.

The iframe:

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

The page is light unless the device asks for dark, and `theme=dark` or `theme=light` decides. It has no header and no controls: the people and a line that credits the data.

## What the address can say

| In the address | What it does |
| --- | --- |
| `count=5` | How many people, 1 to 24. The default is 5. |
| `seed=guide` | The same seed shows the same people every time. Without one, the page picks a new one on each load. |
| `era=showa` | `meiji`, `taisho`, `showa`, `heisei` or `reiwa`. Without it, the years 1950 to 2007. |
| `gender=female` | `female`, `male` or `unisex`. The default is both. |
| `rarity=rare` | `common` (the default), `mixed` or `rare`. |
| `kind=family` | `people` (the default), `family` for family names only, or `given` for given names only. |
| `lang=ja` | The labels in Japanese. The default is English. |
| `theme=dark` | The colours. Without it, the device's choice. |

A value that is not one of those is ignored, and the page says nothing rude about it.

## Before you ship

- **Size the frame.** Three people fit in 360 by 420; the page scrolls inside the frame when there are more.
- **Allow the frame.** A site with a content security policy lists `https://johnmorrisdotca.github.io` in `frame-src`.
- **Host your own copy** by publishing the demo's `embed.html`, `embed.js`, `family.css` and `nanori.css` beside each other, if you do not want to depend on the demo site.
- **Age.** The page counts ages to today, so a page with a seed still shows a person growing a year older on their birthday.
