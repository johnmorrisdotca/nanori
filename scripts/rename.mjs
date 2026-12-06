// Renames the package everywhere: `pnpm rename <new-name>` (lower case, a-z, 0-9 and -). The current name is read from package.json; every
// tracked text file that says it (README, docs, family template, CLI, demo) is changed, then run `pnpm data` and `pnpm check`.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import process from "node:process";

const next = process.argv[2];
if (!next || !/^[a-z][a-z0-9-]*$/.test(next)) throw new Error("Usage: pnpm rename <new-name> (lower case, a-z, 0-9 and -)");
const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const old = pkg.name.replace(/^@[^/]+\//, "");
const title = (id) => id.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
const files = execFileSync("git", ["ls-files"], { encoding: "utf8" }).split("\n").filter((f) => f && !/\.(png|jpg|gz|zip|lock)$|pnpm-lock|^src\/data\//.test(f));
let changed = 0;
for (const file of files) {
  const text = readFileSync(file, "utf8");
  const out = text.replaceAll(old, next).replaceAll(title(old), title(next));
  if (out !== text) {
    writeFileSync(file, out);
    changed++;
  }
}
console.log(`${old} → ${next} in ${changed} files. The Japanese name in scripts/family-template.mjs (kana) and the README's line on the name are yours to change by hand.`);
