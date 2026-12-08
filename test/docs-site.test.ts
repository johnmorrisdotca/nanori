// The documentation site's checks, in `pnpm check`. @johnmorrisdotca/kazoku-ui/docs-site is the family's documentation generator, held to one recorded hash and the day it was last changed.
// This test reads files and builds nothing: the examples are run by `pnpm docs:check` and by the Pages workflow's `pnpm docs:site`, which need the package built.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path: string) => readFileSync(path, "utf8").replace(/\r\n/g, "\n");
const pkg = JSON.parse(read("package.json")) as { scripts: Record<string, string>; devDependencies?: Record<string, string>; dependencies?: Record<string, string> };

test("it is wired in: the scripts and the dev dependencies, never dependencies of the package", () => {
  assert.equal(pkg.scripts["docs:site"], "pnpm build && kazoku-docs-site build");
  assert.equal(pkg.scripts["docs:check"], "pnpm build && kazoku-docs-site check");
  assert.equal(pkg.scripts["size"], "kazoku-docs-site size");
  for (const name of ["pagefind", "marked", "esbuild"]) {
    assert.ok(pkg.devDependencies?.[name], name);
    assert.equal(pkg.dependencies?.[name], undefined, `${name} builds the docs and is never a dependency of the package`);
  }
});
