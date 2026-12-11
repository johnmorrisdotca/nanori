// The package as npm packs it: no demo, docs, tests or tools in it; installed into an empty folder, every entry imports by ESM and by
// require, the main entry makes people, and the command line runs. Run after a build (`pnpm check` does).
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";

const root = process.cwd();
const scratch = mkdtempSync(join(tmpdir(), "nanori-package-"));
const pkg = JSON.parse(readFileSync("package.json", "utf8")) as { name: string; version: string; bin: Record<string, string>; exports: Record<string, unknown> };

function run(command: string, args: string[], cwd: string): string {
  const r = spawnSync(command, args, { cwd, encoding: "utf8", shell: process.platform === "win32" });
  if (r.status !== 0) throw new Error(`${command} ${args.join(" ")} failed: ${r.stdout}\n${r.stderr}`);
  return r.stdout;
}

try {
  const pack = JSON.parse(run("npm", ["pack", "--json", "--ignore-scripts", "--pack-destination", scratch], root)) as Array<{ filename: string; size: number; unpackedSize: number; files: Array<{ path: string }> }>;
  const files = pack[0]!.files.map((f) => f.path);
  if (files.some((f) => /^(demo|docs|scripts|test|e2e|site|src)\//.test(f))) throw new Error("Source, tests or the demo entered the npm package");
  for (const need of ["LICENSE", "NOTICE.md", "README.md", "dist/index.js", "dist/index.d.ts", "dist/full.js", "dist/jmnedict.js", "dist/cli.js", "LICENSES/CC-BY-SA-4.0.txt", "LICENSES/EDRDG/licence.html", "LICENSES/EDRDG/enamdict_doc.html", "LICENSES/EDRDG/JMnedict-DTD.xml"]) if (!files.includes(need)) throw new Error(`${need} is missing from the npm package`);
  writeFileSync(join(scratch, "package.json"), '{ "name": "scratch", "private": true, "type": "module" }\n');
  run("npm", ["install", "--ignore-scripts", "--no-audit", "--no-fund", join(scratch, pack[0]!.filename)], scratch);
  const imports = Object.keys(pkg.exports).filter((key) => key !== "./package.json").map((key) => (key === "." ? pkg.name : `${pkg.name}/${key.slice(2)}`));
  writeFileSync(
    join(scratch, "check.mjs"),
    `import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
for (const name of ${JSON.stringify(imports)}) {
  const esm = await import(name);
  const cjs = require(name);
  assert.deepEqual(Object.keys(esm).filter((k) => k !== "default").sort(), Object.keys(cjs).filter((k) => k !== "default" && k !== "__esModule").sort(), name);
}
const { people, person } = await import(${JSON.stringify(pkg.name)});
assert.equal(people({ count: 100, seed: "pack" }).length, 100);
assert.match(person().name.romaji, / /);
const { toRomaji } = await import(${JSON.stringify(`${pkg.name}/romaji`)});
assert.equal(toRomaji("とうきょう", "keyboard"), "toukyou");
const { dictionaryWaysToWrite } = await import(${JSON.stringify(`${pkg.name}/jmnedict`)});
assert.ok(dictionaryWaysToWrite("Haruto").length > 10);
const { formFixtures } = await import(${JSON.stringify(`${pkg.name}/fixtures`)});
assert.ok(formFixtures().widths.length >= 2);
console.log(${imports.length} + " entries import by ESM and require");
`,
  );
  console.log(run(process.execPath, [join(scratch, "check.mjs")], scratch).trim());
  const bin = Object.keys(pkg.bin)[0]!;
  const out = run("npx", ["--no-install", bin, "--count", "3", "--seed", "pack"], scratch);
  if (out.trim().split("\n").length !== 4) throw new Error(`the command line printed:\n${out}`);
  console.log(`Packed ${files.length} files, ${(pack[0]!.size / 1e6).toFixed(2)} MB packed, ${(pack[0]!.unpackedSize / 1e6).toFixed(2)} MB unpacked (${pkg.name}@${pkg.version}); the command line runs.`);
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
