// What each import costs a page: the entry bundled and minified with esbuild, then gzipped. Fails when one grows past its budget.
// `node scripts/check-bytes.ts` prints the table; `--json` prints it as JSON.
import { gzipSync } from "node:zlib";
import { build } from "esbuild";

export interface Cost {
  name: string;
  ja: string;
  import: string;
  bytes: number;
  gzip: number;
  budget: number;
}

// Budgets are the measured size, minified, rounded up a little: a change that adds more has to say so here.
// Keyboard romaji adds about 1 KB minified wherever toRomaji is bundled.
// Refusing wrong options and reading variation selectors adds about 1 KB to the whole main import, and writing long
// readings in one pass about 100 B to toRomaji. The variant spellings the famous names are checked by add about 800 B to
// person(), and the Kunrei spellings and tsa to tso about 100 B to /romaji.
const ENTRIES: Array<{ name: string; ja: string; entry: string; code?: string; budget: number }> = [
  { name: "person() alone, from the main import", ja: "person() だけ（メインのインポートから）", entry: "src/index.ts", code: 'export { person } from "./src/index.ts";', budget: 314000 },
  { name: "the whole main import (core names)", ja: "メインのインポート全体（よくある名前）", entry: "src/index.ts", budget: 323000 },
  { name: "toRomaji alone, from the main import", ja: "toRomaji だけ（メインのインポートから）", entry: "src/index.ts", code: 'export { toRomaji } from "./src/index.ts";', budget: 6100 },
  { name: "/kana", ja: "/kana（かなの変換）", entry: "src/kana.ts", budget: 3200 },
  { name: "/romaji", ja: "/romaji（ローマ字）", entry: "src/romaji.ts", budget: 7100 },
  { name: "/full (every name)", ja: "/full（すべての名前）", entry: "src/full.ts", budget: 1260000 },
  { name: "/tags (kinds of name, every name)", ja: "/tags（名前の種類。すべての名前）", entry: "src/tags.ts", budget: 1270000 },
  { name: "/jmnedict (dictionary lookups)", ja: "/jmnedict（辞書の検索）", entry: "src/jmnedict.ts", budget: 4250000 },
];

export async function costs(): Promise<Cost[]> {
  const out: Cost[] = [];
  for (const { name, ja, entry, code, budget } of ENTRIES) {
    const result = await build({ ...(code ? { stdin: { contents: code, resolveDir: process.cwd(), loader: "ts" } } : { entryPoints: [entry] }), bundle: true, minify: true, format: "esm", target: "es2022", write: false, legalComments: "none", charset: "utf8", logLevel: "silent" });
    const bytes = result.outputFiles[0]!.contents;
    out.push({ name, ja, import: entry, bytes: bytes.byteLength, gzip: gzipSync(bytes, { level: 9 }).byteLength, budget });
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const table = await costs();
  if (process.argv.includes("--json")) console.log(JSON.stringify(table, null, 2));
  else for (const c of table) console.log(`${c.name.padEnd(40)} ${String(c.bytes).padStart(9)} B minified  ${String(c.gzip).padStart(8)} B gzip   budget ${c.budget}`);
  const over = table.filter((c) => c.bytes > c.budget);
  if (over.length) {
    console.error(`over budget: ${over.map((c) => c.name).join(", ")}`);
    process.exit(1);
  }
}
