// The demo page, once in English and once in Japanese (in ja/). A page is one language; the header's language picker goes to the other.
import { readFileSync } from "node:fs";
import { WORDS, type Lang } from "./words.ts";

interface Family {
  FAMILY_WORDS: Record<"en" | "ja", Record<string, string>>;
  FAMILY_SCRIPT: string;
  familyHead(o: { id: string; title: string; description: string }): string;
  familyHeader(o: { id: string; links?: Array<{ href: string; say: string }> }): string;
  familyFooter(o: { id: string }): string;
}
const family = (await import(new URL("./family-template.mjs", import.meta.url).href)) as Family;
const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { name: string };
export const id = pkg.name.replace(/^@[^/]+\//, "");

/** Puts each element's words in it, from the data-say it carries, so the page is whole before any script runs. */
function filled(html: string, lang: Lang): string {
  const all = { ...family.FAMILY_WORDS[lang], ...WORDS[lang] } as Record<string, unknown>;
  return html
    .replace(/(<(\w+)[^>]*\sdata-say="(\w+)"[^>]*>)(<\/\2>)/g, (whole, open: string, _tag: string, key: string, close: string) => (typeof all[key] === "string" ? `${open}${all[key]}${close}` : whole))
    .replace(/\{\{(\w+)\}\}/g, (whole, key: string) => (typeof all[key] === "string" ? (all[key] as string) : whole));
}

export function renderDemo(lang: Lang): string {
  const root = lang === "ja" ? "../" : "";
  const w = WORDS[lang];
  let body = readFileSync(new URL("../demo/index.html", import.meta.url), "utf8");
  body = body.slice(body.indexOf("<!--family:header-->") + "<!--family:header-->".length, body.indexOf("<!--family:footer-->"));
  const other = lang === "ja" ? `${root}index.html` : `${root}ja/index.html`;
  const scripts =
    `<script>${family.FAMILY_SCRIPT}</script>` +
    `<script>try{localStorage.setItem(${JSON.stringify(`${id}.page.lang`)},${JSON.stringify(lang)});}catch(e){}var familyLang=familyLanguage({id:${JSON.stringify(id)},words:${JSON.stringify({ en: WORDS.en, ja: WORDS.ja })}});` +
    `document.addEventListener("kazoku-languagechange",function(e){var l=e.detail.lang;if(l!==${JSON.stringify(lang)}&&(l==="en"||l==="ja")){location.href=${JSON.stringify(other)}+location.search+location.hash;}});</script>` +
    `<script type="module" src="${root}demo.js"></script>`;
  const page = `<!doctype html>\n<html lang="${lang}"><head>${family.familyHead({ id, title: w.title, description: w.description })}<link rel="stylesheet" href="${root}family.css"><link rel="stylesheet" href="${root}nanori.css"></head>\n<body><main>${family.familyHeader({ id })}\n${body}\n${family.familyFooter({ id })}</main>${scripts}</body></html>\n`;
  return filled(page, lang);
}
