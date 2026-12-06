// Brings the data up to date, by hand (nothing runs it on a timer): fetches today's sources into ~/Projects/backups/nanori/<day>-sources
// (NANORI_SOURCES names another folder), rebuilds the tables, runs the quality and coverage checks, rewrites the Japanese word list and shows what changed.
//   pnpm refresh          NANORI_DAY=2026-12-06 pnpm refresh   (a day already fetched is not fetched again)
// Then run `pnpm check`, look at the diff, and commit.
import { execFileSync } from "node:child_process";
import process from "node:process";

const day = process.env.NANORI_DAY ?? new Date().toLocaleDateString("en-CA");
const env = { ...process.env, NANORI_DAY: day };
const run = (script) => {
  console.log(`\n== node ${script}`);
  execFileSync(process.execPath, [script], { env, stdio: "inherit" });
};

console.log(`refreshing the data for ${day}`);
for (const script of ["scripts/fetch-sources.mjs", "scripts/build-data.mjs", "scripts/quality.ts", "scripts/coverage.mjs", "scripts/strings-ja.ts"]) run(script);

console.log("\n== what changed");
console.log(execFileSync("git", ["diff", "--stat", "--", "src/data", "data", "docs/coverage.md"], { encoding: "utf8" }) || "nothing: the data is the same as the last build");
console.log("Next: run `pnpm check`, read the diff, and commit.");
