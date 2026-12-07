import assert from "node:assert/strict";
import { test } from "node:test";
import * as core from "../src/index.ts";
import * as full from "../src/full.ts";

// Contract checked against the published nihon-name-generator 1.0.0 README and lib/index.js.
// https://www.npmjs.com/package/nihon-name-generator/v/1.0.0
const nameKeys = ["kanji", "kanjiCount", "meaning", "reading", "romaji", "tags"];
function checkName(name: ReturnType<typeof core.generateGivenNames>[number], given: boolean, search = false) {
  assert.deepEqual(Object.keys(name).sort(), [...nameKeys, ...(given ? ["gender"] : []), ...(search ? ["type"] : [])].sort());
  for (const key of ["kanji", "reading", "romaji", "meaning"] as const) assert.equal(typeof name[key], "string");
  assert.ok(Number.isInteger(name.kanjiCount) && name.kanjiCount >= 0);
  assert.equal(name.kanjiCount, [...name.kanji].filter(core.isKanjiChar).length);
  assert.ok(Array.isArray(name.tags) && name.tags.every((tag) => typeof tag === "string"));
  if (given) assert.match(name.gender!, /^(male|female|unisex)$/);
}

for (const [entry, api] of [["main", core], ["/full", full]] as const) {
  test(`${entry}: legacy generators follow the 1.0.0 field shapes and requested counts`, () => {
    assert.equal(api.generateSurnames().length, 1);
    assert.equal(api.generateGivenNames().length, 1);
    assert.equal(api.generateFullNames().length, 1);
    const surnames = api.generateSurnames({ count: 10, kanjiCount: "2", tag: "nature", seed: 4 });
    assert.equal(surnames.length, 10);
    for (const name of surnames) {
      checkName(name, false);
      assert.equal(name.kanjiCount, 2);
      assert.ok(name.tags.some((tag) => ["plants", "flowers", "land", "water", "sea", "sky", "seasons", "animals"].includes(tag)));
    }
    const givenNames = api.generateGivenNames({ count: 10, gender: "female", kanjiCount: 2, seed: 4 });
    assert.equal(givenNames.length, 10);
    for (const name of givenNames) {
      checkName(name, true);
      assert.equal(name.gender, "female");
      assert.equal(name.kanjiCount, 2);
    }
    for (const gender of ["female", "unisex"] as const) {
      const names = api.generateFullNames({ count: 5, gender, seed: 4 });
      assert.equal(names.length, 5);
      for (const name of names) {
        const { surname, givenName, ...combined } = name;
        checkName(surname, false);
        checkName(givenName, true);
        checkName(combined, true);
        assert.equal(name.gender, gender);
        assert.equal(name.gender, givenName.gender);
        for (const key of ["kanji", "reading", "romaji", "meaning"] as const) {
          assert.equal(name[key], surname[key] + (key === "meaning" ? " + " : " ") + givenName[key]);
        }
        assert.equal(name.kanjiCount, surname.kanjiCount + givenName.kanjiCount);
        assert.deepEqual(name.tags, [...new Set([...surname.tags, ...givenName.tags])]);
      }
    }
    // Nanori extends the documented 1–10 count range.
    assert.equal(api.generateSurnames({ count: 25, seed: 1 }).length, 25);
  });

  test(`${entry}: legacy search, tags and statistics keep their field shapes`, () => {
    const surnames = api.searchNames("SATO", { type: "surname" });
    const givenNames = api.searchNames("Hiroshi", { type: "given", gender: "male" });
    assert.ok(surnames.length && givenNames.length);
    for (const name of surnames) {
      checkName(name, false, true);
      assert.equal(name.type, "surname");
    }
    for (const name of givenNames) {
      checkName(name, true, true);
      assert.equal(name.type, "given");
      assert.equal(name.gender, "male");
    }
    assert.deepEqual(api.searchNames("qxzqxz"), []);
    const { familyNames: surnamesCount, maleNames, femaleNames, unisexNames, themes } = api.stats();
    const tags = api.getAvailableTags();
    assert.deepEqual(tags, themes);
    assert.equal(new Set(tags).size, tags.length);
    assert.deepEqual(api.getStats(), {
      surnames: surnamesCount, maleNames, femaleNames, unisexNames,
      totalNames: surnamesCount + maleNames + femaleNames + unisexNames,
      availableTags: tags,
    });
  });
}
