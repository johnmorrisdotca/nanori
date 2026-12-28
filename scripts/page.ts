// The demo page, once in English and once in Japanese (in ja/). A page is one language; the header's language picker goes to the other.
import { readFileSync } from "node:fs";
import { pageCreditsHtml } from "@johnmorrisdotca/kazoku-ui/page-frame";
import { ruby } from "@johnmorrisdotca/kazoku-ui/ruby";
import { WORDS, type Lang } from "./words.ts";
import { readingsOf } from "../src/index.ts";

interface Family {
  FAMILY_WORDS: Record<"en" | "ja", Record<string, string>>;
  FAMILY_SCRIPT: string;
  familyHead(o: { id: string; title: string; description: string }): string;
  familyHeader(o: { id: string; links?: Array<{ href: string; say: string }> }): string;
  familyFooter(o: { id: string; credits: string; creditsJa: string; creditsHref: string }): string;
  withFamilyTabs(html: string, options: { id: string; docs: string; api: string }): string;
}
const family = (await import("@johnmorrisdotca/kazoku-ui/family-template")) as Family;
const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { name: string };
export const id = pkg.name.replace(/^@[^/]+\//, "");
const NOTICE = "https://github.com/johnmorrisdotca/nanori/blob/main/NOTICE.md";

/** demo/embed.html, the page a site puts in an iframe: the credit line, and no header. */
export function renderEmbed(): string {
  const html = readFileSync(new URL("../demo/embed.html", import.meta.url), "utf8");
  return html.replace("<!--frame:credits-->", pageCreditsHtml({ en: WORDS.en.embedFrameCredit, ja: WORDS.ja.embedFrameCredit }, { embed: true, href: NOTICE }));
}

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
  body = body.replace("{{readingsIntroHtml}}", w.readingsIntro.replace(/[林翔]/g, (name) =>
    `<span lang="ja">${ruby(name, readingsOf(name)[0]?.hiragana)}</span>`,
  ));
  const other = lang === "ja" ? `${root}index.html` : `${root}ja/index.html`;
  const scripts =
    `<script>${family.FAMILY_SCRIPT}</script>\n<script type="module" src="${root}kazoku-parts.js"></script>` +
    `<script>try{localStorage.setItem(${JSON.stringify(`${id}.page.lang`)},${JSON.stringify(lang)});}catch(e){}var familyLang=familyLanguage({id:${JSON.stringify(id)},words:${JSON.stringify({ en: WORDS.en, ja: WORDS.ja })}});` +
    `document.addEventListener("kazoku-languagechange",function(e){var l=e.detail.lang;if(l!==${JSON.stringify(lang)}&&(l==="en"||l==="ja")){location.href=${JSON.stringify(other)}+location.search+location.hash;}});</script>` +
    `<script type="module" src="${root}demo.js"></script>`;
  const docs = { href: lang === "ja" ? `${root}docs/ja/index.html` : "docs/index.html", say: "docs" };
  const header = family.familyHeader({ id, links: [docs, { href: `${root}api.html`, say: "api" }] }).replace(
    /<h1>([^<]*)<span lang="ja">([^<]*)<\/span><\/h1>/,
    (_, name: string, written: string) => `<h1 aria-label="${name} ${written}">${name}<span lang="ja">${ruby(written, w.nameReading)}</span></h1>`,
  );
  const page = `<!doctype html>\n<html lang="${lang}"><head>${family.familyHead({ id, title: w.title, description: w.description })}<link rel="stylesheet" href="${root}family.css"><link rel="stylesheet" href="${root}nanori.css"></head>\n<body><main>${header}\n${body}\n${family.familyFooter({ id, credits: WORDS.en.credit, creditsJa: WORDS.ja.credit, creditsHref: NOTICE })}</main>${scripts}</body></html>\n`;
  return filled(family.withFamilyTabs(page, { id, docs: docs.href, api: `${root}api.html` }), lang);
}
