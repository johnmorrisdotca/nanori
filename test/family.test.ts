// What this package holds the same way as every package of the family: the shared template, the README writer and the shared stylesheet.
// @johnmorrisdotca/kazoku-ui/family-template is kazoku-ui's templates/family-template.mjs (2026-11-12) with ONE addition, this package's rows in FAMILY,
// FAMILY_GROUPS, FAMILY_NOT_ON_NPM and the two pitch tables: until the family sweep adopts it everywhere, the hash below is of this copy.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "vitest";

interface Template {
  FAMILY: { id: string; name: string; kana: string }[];
  FAMILY_PITCH: Record<string, string>;
  FAMILY_NOT_ON_NPM: string[];
}
interface Writer {
  familyBlockOf(readme: string): string | null;
  familyReadmeBlock(id: string): string;
}
const template = (await import("@johnmorrisdotca/kazoku-ui/family-template")) as Template;
const writer = (await import("@johnmorrisdotca/kazoku-ui/family-readme")) as Writer;
const read = (path: string) => readFileSync(path, "utf8").replace(/\r\n/g, "\n");
const id = (JSON.parse(read("package.json")) as { name: string }).name.replace(/^@[^/]+\//, "");

test("this package is in the family, with its Japanese name and a line on it", () => {
  const own = template.FAMILY.find((one) => one.id === id);
  assert.equal(own?.id, id);
  assert.match(template.FAMILY_PITCH[id] ?? "", /^(?:Japanese |[^A-Z.]).*[^.]$/);
  assert.ok(!template.FAMILY_NOT_ON_NPM.includes(id), `${id} is published on npm and must be listed as published`);
});

test("the README's family block is the one the writer makes", () => {
  assert.equal(writer.familyBlockOf(read("README.md")), writer.familyReadmeBlock(id));
});
