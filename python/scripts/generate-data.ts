/**
 * Writes what the Python package is built from, out of the one source in ../src: the name tables, the lists, the
 * character classes and the tags into src/nanori/data/, and the licence files beside pyproject.toml. Nothing here is
 * typed by hand, and none of it is committed. Run it from the repository root: node python/scripts/generate-data.ts
 */
import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import famousCore from "../../src/data/famous-core.ts";
import famousMore from "../../src/data/famous-more.ts";
import givenCore from "../../src/data/given-core.ts";
import givenMore from "../../src/data/given-more.ts";
import jmnedict from "../../src/data/jmnedict.ts";
import kanjiAll from "../../src/data/kanji-all.ts";
import kanjiCore from "../../src/data/kanji-core.ts";
import * as lists from "../../src/data/lists.ts";
import surnamesCore from "../../src/data/surnames-core.ts";
import surnamesMore from "../../src/data/surnames-more.ts";
import { DATASET_VERSION } from "../../src/data/version.ts";
import { famousKey } from "../../src/famous-variants.ts";
import { isKanjiChar } from "../../src/kana.ts";
import { NANORI_TAGS } from "../../src/tags.ts";

const root = fileURLToPath(new URL("../../", import.meta.url));
const python = `${root}python/`;
const out = `${python}src/nanori/data/`;
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const tables = {
  "surnames-core": surnamesCore,
  "surnames-more": surnamesMore,
  "given-core": givenCore,
  "given-more": givenMore,
  "kanji-core": kanjiCore,
  "kanji-all": kanjiAll,
  "famous-core": famousCore,
  "famous-more": famousMore,
  jmnedict,
};
for (const [name, text] of Object.entries(tables)) writeFileSync(`${out}${name}.txt`, text);

/** The code points a test holds for, as [first, last] runs. */
function ranges(test: (ch: string) => boolean): Array<[number, number]> {
  const found: Array<[number, number]> = [];
  for (let code = 0; code <= 0x10ffff; code++) {
    if (!test(String.fromCodePoint(code))) continue;
    const last = found.at(-1);
    if (last && last[1] === code - 1) last[1] = code;
    else found.push([code, code]);
  }
  return found;
}

/** The spellings taken as one for famous people, as a table from a character to the one it is compared as. */
const famousGroups: Record<string, string> = {};
for (let code = 0; code <= 0x3ffff; code++) {
  const ch = String.fromCodePoint(code);
  const as = famousKey(ch);
  if (as !== ch) famousGroups[ch] = as;
}

writeFileSync(
  `${out}lists.json`,
  JSON.stringify({
    ...lists,
    DATASET_VERSION,
    famousGroups,
    // Unicode's scripts as the JavaScript engine has them, since Python's regular expressions have none
    nameScripts: ranges((ch) => /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(ch)),
    han: ranges((ch) => /\p{Script=Han}/u.test(ch)),
    kanjiChar: ranges(isKanjiChar),
    tags: NANORI_TAGS,
  }),
);

for (const file of ["LICENSE", "NOTICE.md"]) cpSync(`${root}${file}`, `${python}${file}`);
rmSync(`${python}LICENSES`, { recursive: true, force: true });
cpSync(`${root}LICENSES`, `${python}LICENSES`, { recursive: true });
console.log(`nanori data ${DATASET_VERSION} written to python/src/nanori/data`);
