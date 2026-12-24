// The text that puts names in a page, for each way a page is made. Nanori has no element: a page asks for the names (`people`, `surnames` or
// `givenNames`) and writes them, so each way is the same call in that way's own shape, and the embed page does it with no script at all.
import { embedSnippet, type EmbedKind } from "@johnmorrisdotca/kazoku-ui/embed-panel";
import { WORDS, type Lang } from "../scripts/words.ts";

export const PACKAGE = "@johnmorrisdotca/nanori";
export const SITE = "https://johnmorrisdotca.github.io/nanori/";
export const KINDS = ["people", "family", "given"] as const;
export const COUNTS = [3, 5, 10] as const;
export const ERAS = ["any", "meiji", "taisho", "showa", "heisei", "reiwa"] as const;
export const GENDERS = ["any", "female", "male", "unisex"] as const;

export interface Choice {
  kind: (typeof KINDS)[number];
  count: number;
  era: (typeof ERAS)[number];
  gender: (typeof GENDERS)[number];
  seed: string;
}

/** The arguments of the call: only what differs from the package's own defaults. */
function options(choice: Choice): string {
  const parts = [`count: ${choice.count}`, `seed: ${JSON.stringify(choice.seed).replace(/</g, "\\u003c")}`];
  if (choice.era !== "any" && choice.kind !== "family") parts.push(`era: "${choice.era}"`);
  if (choice.gender !== "any" && choice.kind !== "family") parts.push(`gender: "${choice.gender}"`);
  return `{ ${parts.join(", ")} }`;
}

const call = (choice: Choice): { name: string; use: string; fields: string; key: string } =>
  choice.kind === "family"
    ? { name: "surnames", use: `surnames(${options(choice)})`, fields: "{one.kanji} {one.romaji}", key: "one.kanji + one.hiragana" }
    : choice.kind === "given"
      ? { name: "givenNames", use: `givenNames(${options(choice)})`, fields: "{one.kanji} {one.romaji}", key: "one.kanji + one.hiragana" }
      : { name: "people", use: `people(${options(choice)})`, fields: "{one.name.kanji} {one.name.romaji}", key: "one.name.kanji + one.name.hiragana" };
// biome-ignore lint/suspicious/noTemplateCurlyInString: This inserts a literal placeholder into the exported example.
const dollar = (fields: string): string => fields.replace(/\{([^}]+)\}/g, "${$1}");
const indent = (text: string, by: string): string => text.split("\n").map((line) => `${by}${line}`).join("\n");

/** The code for one of the ways a page is made that write the names: `html`, `module`, `react`, `vue`, `angular` or `svelte`. */
export function embedCode(kind: string, choice: Choice, version: string): string | undefined {
  const c = call(choice);
  const mine = `import { ${c.name} } from "${PACKAGE}";`;
  const list = `const rows = ${c.use};`;
  switch (kind) {
    case "html":
      return `<ul id="names" lang="ja"></ul>\n<script type="module">\n  import { ${c.name} } from "https://cdn.jsdelivr.net/npm/${PACKAGE}@${version}/dist/index.js";\n\n  ${list}\n  const items = rows.map((one) => Object.assign(document.createElement("li"), { textContent: \`${dollar(c.fields)}\` }));\n  document.querySelector("#names").replaceChildren(...items);\n</script>`;
    case "module":
      return `${mine}\n\n${list}\nconst items = rows.map((one) => Object.assign(document.createElement("li"), { textContent: \`${dollar(c.fields)}\` }));\ndocument.querySelector("#names").replaceChildren(...items);`;
    case "react":
      return `${mine}\n\nexport function Names() {\n  ${list}\n  return (\n    <ul lang="ja">\n      {rows.map((one) => (\n        <li key={${c.key}}>${c.fields}</li>\n      ))}\n    </ul>\n  );\n}`;
    case "vue":
      return `<script setup>\n${mine}\n\n${list}\n</script>\n\n<template>\n  <ul lang="ja">\n    <li v-for="one in rows" :key="${c.key}">${c.fields.replace(/\{([^}]+)\}/g, "{{ $1 }}")}</li>\n  </ul>\n</template>`;
    case "angular":
      return `import { Component } from "@angular/core";\n${mine}\n\n@Component({\n  selector: "app-names",\n  standalone: true,\n  template: \`\n    <ul lang="ja">\n      @for (one of rows; track ${c.key}) {\n        <li>${c.fields.replace(/\{([^}]+)\}/g, "{{ $1 }}")}</li>\n      }\n    </ul>\n  \`,\n})\nexport class NamesComponent {\n  readonly rows = ${c.use};\n}`;
    case "svelte":
      return `<script>\n${indent(mine, "  ")}\n\n  ${list}\n</script>\n\n<ul lang="ja">\n  {#each rows as one (${c.key})}\n    <li>${c.fields}</li>\n  {/each}\n</ul>`;
    default:
      return undefined;
  }
}

/** What the embed page's address says for a choice (what is the page's own default is left out). */
export function frameQuery(choice: Choice, language: string, theme: string | undefined): string {
  const query = new URLSearchParams({ count: String(choice.count), seed: choice.seed });
  if (choice.kind !== "people") query.set("kind", choice.kind);
  if (choice.era !== "any" && choice.kind !== "family") query.set("era", choice.era);
  if (choice.gender !== "any" && choice.kind !== "family") query.set("gender", choice.gender);
  if (language === "ja") query.set("lang", "ja");
  if (theme === "dark" || theme === "light") query.set("theme", theme);
  return query.toString();
}

/** The `iframe` way: the embed page at a width. `base` is where the page is: the published site for the copied code, the demo's own copy for the picture beside it. */
export function frameCode(query: string, language: Lang, width: number, base: string): string {
  const kind: EmbedKind = "iframe";
  return embedSnippet(kind, {
    package: PACKAGE,
    cdn: "",
    tag: "nanori-names",
    element: "",
    entries: [],
    attrs: [],
    name: "names",
    iframe: { src: `${base}embed.html?${query}`, title: WORDS[language].embedTitle, width, height: Math.round(width * 1.1667) },
  });
}
