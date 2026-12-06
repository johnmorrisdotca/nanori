// The documentation site's checks, in `pnpm check`. scripts/docs-site.mjs is the family's documentation generator, held to one recorded hash and the day it was last changed.
// This test reads files and builds nothing: the examples are run by `pnpm docs:check` and by the Pages workflow's `pnpm docs:site`, which need the package built.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const docs = (await import(new URL("../scripts/docs-site.mjs", import.meta.url).href)) as { DOCS_SITE_VERSION: string };
const read = (path: string) => readFileSync(path, "utf8").replace(/\r\n/g, "\n");
const pkg = JSON.parse(read("package.json")) as { scripts: Record<string, string>; devDependencies?: Record<string, string>; dependencies?: Record<string, string> };

const RECORDED = { version: "2026-11-29-tabs-parts", sha256: "fd66c9fcf7d1d9313ac695e3e26a8b28dc239f704431ab0d26d15e64407b34de" };

test("the generator is the family's, byte for byte", () => {
  assert.equal(docs.DOCS_SITE_VERSION, RECORDED.version);
  assert.equal(createHash("sha256").update(readFileSync("scripts/docs-site.mjs")).digest("hex"), RECORDED.sha256);
});

test("it is wired in: the scripts and the dev dependencies, never dependencies of the package", () => {
  assert.equal(pkg.scripts["docs:site"], "pnpm build && node scripts/docs-site.mjs build");
  assert.equal(pkg.scripts["docs:check"], "pnpm build && node scripts/docs-site.mjs check");
  assert.equal(pkg.scripts["size"], "node scripts/docs-site.mjs size");
  for (const name of ["pagefind", "marked", "esbuild"]) {
    assert.ok(pkg.devDependencies?.[name], name);
    assert.equal(pkg.dependencies?.[name], undefined, `${name} builds the docs and is never a dependency of the package`);
  }
});
