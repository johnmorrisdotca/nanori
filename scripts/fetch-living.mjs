// The people of the source who are alive and have a Wikipedia article (Wikidata, CC0): their full names are the ones generation avoids.
// Reads the people files already in the folder, asks Wikidata about them in batches, and writes wikidata-living-notable.tsv (?p, ?links).
//   node scripts/fetch-living.mjs <sources folder>
// Safe to run twice: a file already there is kept.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";
import { cutShort } from "./cut-short.ts";

const AGENT = "nanori-data-build/0.1 (offline data build)";
const ENDPOINT = "https://query.wikidata.org/sparql";
const NAME = "wikidata-living-notable.tsv";

export async function fetchLiving(dir, retrieved = new Date()) {
  const file = join(dir, NAME);
  if (existsSync(file)) {
    console.log(`kept   ${NAME}`);
    return;
  }
  // nobody born more than 110 years ago is taken to be alive
  const first = retrieved.getUTCFullYear() - 110;
  const ids = new Set();
  for (const name of readdirSync(dir).filter((f) => /^wikidata-people-\d+-\d+\.tsv$/.test(f)))
    for (const line of readFileSync(join(dir, name), "utf8").split("\n").slice(1)) {
      const cells = line.split("\t");
      const year = Number((cells[4] ?? "").replace(/^"/, "").slice(0, 4));
      const id = /\/(Q\d+)>?$/.exec(cells[0] ?? "")?.[1];
      if (id && year >= first) ids.add(id);
    }
  const all = [...ids].sort();
  const rows = [];
  for (let i = 0; i < all.length; i += 1500) {
    const query = `SELECT ?p ?links WHERE { VALUES ?p { ${all.slice(i, i + 1500).map((id) => `wd:${id}`).join(" ")} } ?p wikibase:sitelinks ?links. FILTER(?links >= 1) FILTER NOT EXISTS { ?p wdt:P570 [] } }`;
    for (let attempt = 1; ; attempt++) {
      await new Promise((r) => setTimeout(r, 1000));
      const res = await fetch(ENDPOINT, { method: "POST", headers: { "User-Agent": AGENT, Accept: "text/tab-separated-values", "Content-Type": "application/x-www-form-urlencoded" }, body: `query=${encodeURIComponent(query)}`, signal: AbortSignal.timeout(120_000) }).catch((error) => ({ ok: false, status: String(error), headers: new Headers() }));
      const text = res.ok ? await res.text() : "";
      if (res.ok && !cutShort(text)) {
        rows.push(...text.split("\n").slice(1).filter(Boolean));
        break;
      }
      if (attempt === 6) throw new Error(`could not fetch ${NAME} (batch ${i / 1500 + 1}: ${res.status})`);
      console.log(`retry  ${NAME} batch ${i / 1500 + 1} (${res.status})`);
      await new Promise((r) => setTimeout(r, (Number(res.headers.get("retry-after")) || 10 * attempt) * 1000));
    }
  }
  writeFileSync(file, `?p\t?links\n${rows.join("\n")}\n`);
  console.log(`saved  ${NAME} ${rows.length} people of ${all.length} born from ${first}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await fetchLiving(process.argv[2] ?? ".");
