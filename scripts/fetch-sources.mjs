// Downloads the raw sources into a folder outside the repository (NANORI_SOURCES, default ~/Projects/backups/nanori/<day>-sources).
// The files are untrusted input: scripts/build-data.mjs reads them as text and keeps only what it checks. Safe to run twice: a file already there is kept.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { cutShort } from "./cut-short.ts";
import { fetchLiving } from "./fetch-living.mjs";

const day = process.env.NANORI_DAY ?? "2026-12-06";
const dir = process.env.NANORI_SOURCES ?? join(homedir(), "Projects", "backups", "nanori", `${day}-sources`);
mkdirSync(dir, { recursive: true });
const AGENT = "nanori-data-build/0.1 (offline data build)";
const ENDPOINT = "https://query.wikidata.org/sparql";

async function save(name, url, init, optional = false) {
  const file = join(dir, name);
  const query = url.startsWith(ENDPOINT);
  if (existsSync(file) && !(query && cutShort(readFileSync(file, "utf8")))) {
    console.log(`kept   ${name}`);
    return true;
  }
  for (let attempt = 1; attempt <= 6; attempt++) {
    await new Promise((r) => setTimeout(r, 1500));
    const res = await fetch(url, { headers: { "User-Agent": AGENT, ...(init?.headers ?? {}) }, signal: AbortSignal.timeout(120_000) }).catch((error) => ({ ok: false, status: String(error), headers: new Headers() }));
    const body = res.ok ? Buffer.from(await res.arrayBuffer()) : null;
    if (body && !(query && cutShort(body.toString("utf8")))) {
      writeFileSync(file, body);
      console.log(`saved  ${name} ${body.length} bytes`);
      return true;
    }
    console.log(`retry  ${name} (${body ? "cut short" : res.status})`);
    const wait = Number(res.headers.get("retry-after")) || 10 * attempt;
    await new Promise((r) => setTimeout(r, wait * 1000));
  }
  if (optional) return false;
  throw new Error(`could not fetch ${name}`);
}

const sparql = (query) => `${ENDPOINT}?query=${encodeURIComponent(query)}`;
const tsv = { headers: { Accept: "text/tab-separated-values" } };

const people = (from, to) => peopleBetween(`${from}-01-01`, `${to}-01-01`);
const peopleBetween = (from, to) => `SELECT ?p ?label ?kana ?sex ?birth ?pob ?famkana ?famlabel WHERE {
  ?p wdt:P31 wd:Q5; wdt:P27 wd:Q17; wdt:P1814 ?kana; wdt:P569 ?birth.
  FILTER(?birth >= "${from}"^^xsd:dateTime && ?birth < "${to}"^^xsd:dateTime)
  ?p rdfs:label ?label FILTER(lang(?label) = "ja")
  OPTIONAL { ?p wdt:P21 ?sex }
  OPTIONAL { ?p wdt:P19 ?pob }
  OPTIONAL { ?p wdt:P734 ?fam. ?fam wdt:P1814 ?famkana. OPTIONAL { ?fam wdt:P1705 ?famlabel } }
}`;

const spans = [[1868, 1890], [1890, 1910]];
for (let y = 1910; y < 1935; y += 5) spans.push([y, y + 5]);
for (let y = 1935; y < 2027; y++) spans.push([y, y + 1]);
for (const [from, to] of spans) {
  const name = `wikidata-people-${from}-${to}.tsv`;
  if (await save(name, sparql(people(from, to)), tsv, to - from === 1)) continue;
  if (existsSync(join(dir, name)) && !cutShort(readFileSync(join(dir, name), "utf8"))) continue;
  // a busy year times out: ask for it a quarter at a time and join the four
  const parts = [];
  for (const [a, b] of [["01-01", "04-01"], ["04-01", "07-01"], ["07-01", "10-01"], ["10-01", null]]) {
    const part = `${name}.q${a.slice(0, 2)}`;
    await save(part, sparql(peopleBetween(`${from}-${a}`, b ? `${from}-${b}` : `${to}-01-01`)), tsv);
    parts.push(readFileSync(join(dir, part), "utf8"));
  }
  writeFileSync(join(dir, name), parts.map((text, i) => (i === 0 ? text : text.slice(text.indexOf("\n") + 1))).join(""));
  for (const [a] of [["01"], ["04"], ["07"], ["10"]]) (await import("node:fs")).rmSync(join(dir, `${name}.q${a}`));
  console.log(`joined ${name} from four quarters`);
}

await save(
  "wikidata-birthplace-prefecture.tsv",
  sparql(`SELECT ?pob ?pref WHERE {
  { SELECT DISTINCT ?pob WHERE { ?p wdt:P27 wd:Q17; wdt:P1814 []; wdt:P19 ?pob } }
  ?pob wdt:P131* ?pref. ?pref wdt:P31 wd:Q50337.
}`),
  tsv,
);
await save("wikidata-prefectures.tsv", sparql(`SELECT ?pref ?iso ?ja ?en WHERE { ?pref wdt:P31 wd:Q50337; wdt:P300 ?iso. ?pref rdfs:label ?ja FILTER(lang(?ja) = "ja") ?pref rdfs:label ?en FILTER(lang(?en) = "en") }`), tsv);
// people known by a stage or ring name, which are not names a family gives: sumo wrestlers, rakugo performers, kabuki actors, professional
// wrestlers, haiku poets, and the traditional arts whose schools give their members names (shamisen players, nihon-buyō dancers, jōruri chanters)
await save("wikidata-stage-names.tsv", sparql(`SELECT DISTINCT ?p WHERE { VALUES ?occ { wd:Q2727289 wd:Q11620676 wd:Q48146261 wd:Q13474373 wd:Q11386386 wd:Q51844772 wd:Q105581958 wd:Q100951393 } ?p wdt:P27 wd:Q17; wdt:P1814 []; wdt:P106 ?occ. }`), tsv);
// painters, nihonga painters, ukiyo-e artists, calligraphers and potters: those born before 1912 were mostly known by an art name (号 gō)
await save("wikidata-art-names.tsv", sparql(`SELECT DISTINCT ?p WHERE { VALUES ?occ { wd:Q1028181 wd:Q16485594 wd:Q33082999 wd:Q3303330 wd:Q3400050 } ?p wdt:P27 wd:Q17; wdt:P1814 []; wdt:P106 ?occ. }`), tsv);
// people whose label is not the name they were born with: a recorded birth name (P1477) or pseudonym (P742) marks a pen or stage name
await save("wikidata-birth-names.tsv", sparql(`SELECT DISTINCT ?p ?birth ?pseudonym WHERE { ?p wdt:P27 wd:Q17; wdt:P1814 []. { ?p wdt:P1477 ?birth } UNION { ?p wdt:P742 ?pseudonym } }`), tsv);
// given-name items (male, female or unisex given name) with their kana: whom a name is given to, for names with few bearers
await save("wikidata-given-name-items.tsv", sparql(`SELECT ?item ?type ?label ?kana WHERE { VALUES ?type { wd:Q12308941 wd:Q11879590 wd:Q3409032 } ?item wdt:P31 ?type; wdt:P1814 ?kana. OPTIONAL { ?item rdfs:label ?label FILTER(lang(?label) = "ja") } }`), tsv);
// which of the people are alive, and on how many Wikimedia sites: the full names of the famous ones are the ones generation avoids
await fetchLiving(dir, new Date(`${day}T00:00:00Z`));
await save("Unihan.zip", "https://www.unicode.org/Public/UCD/latest/ucd/Unihan.zip");
await save("JMnedict.xml.gz", "http://ftp.edrdg.org/pub/Nihongo/JMnedict.xml.gz");
// the Group's licence and the JMnedict documentation, which the licence asks a software package to carry (copied to LICENSES/EDRDG by the build)
await save("edrdg-licence.html", "https://www.edrdg.org/edrdg/licence.html");
await save("edrdg-jmnedict-doc.html", "https://www.edrdg.org/enamdict/enamdict_doc.html");

const sums = {};
for (const name of (await import("node:fs")).readdirSync(dir).filter((n) => !n.endsWith(".json") && !/\.q\d\d$/.test(n)).sort()) sums[name] = createHash("sha256").update(readFileSync(join(dir, name))).digest("hex");
writeFileSync(join(dir, "sha256.json"), `${JSON.stringify({ retrieved: day, sha256: sums }, null, 2)}\n`);
console.log(`done: ${Object.keys(sums).length} files in ${dir}`);
