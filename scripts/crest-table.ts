// The table from a family name to its crests, made at build time from the installed Kamon Crests (a devDependency, never loaded by the page): the whole manifest
// is about 900 KB, this is a few KB. A name matches on its kanji and its reading in hiragana; a crest whose house has no reading matches on the kanji alone.
import { readFileSync } from "node:fs";
import { MANIFEST } from "@johnmorrisdotca/kamon-crests/manifest";
import type { CrestTable } from "../demo/crests.ts";

type Records = ReadonlyArray<{ id: string; families: ReadonlyArray<{ ja: string; reading?: string }> }>;

export function crestTable(version: string, records: Records = MANIFEST): CrestTable {
  const crests: CrestTable["crests"] = {};
  for (const { id, families } of records) {
    for (const { ja, reading } of families) {
      crests[ja] ??= {};
      const key = reading ?? "";
      crests[ja][key] ??= [];
      const ids = crests[ja][key];
      if (!ids.includes(id)) ids.push(id);
    }
  }
  return { version, crests };
}

export const installedVersion = (root = "node_modules/@johnmorrisdotca/kamon-crests"): string => (JSON.parse(readFileSync(`${root}/package.json`, "utf8")) as { version: string }).version;
