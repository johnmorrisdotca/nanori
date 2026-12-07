import assert from "node:assert/strict";
import { test } from "node:test";
import { formFixtures } from "../src/fixtures.ts";
import { checkReading, DATASET_VERSION, normalizeKana, sameName, sortByReading } from "../src/index.ts";

test("form fixture bundles preserve source names and expected normalization", () => {
  const fixture = formFixtures();
  assert.equal(fixture.datasetVersion, DATASET_VERSION);
  assert.deepEqual(formFixtures(), fixture);
  assert.notEqual(formFixtures().widths, fixture.widths);

  const variant = fixture.rareKanji.find((row) => row.written === "髙橋");
  assert.deepEqual(variant, { written: "髙橋", reading: "たかはし", standard: "高橋" });
  assert.equal(new Set(fixture.rareKanji.map((row) => row.written)).size, fixture.rareKanji.length);
  for (const row of fixture.rareKanji) {
    assert.ok(sameName(row.written, row.standard));
    assert.equal(checkReading(row.written, row.reading, "family").verdict, "known");
  }

  for (const { written, inputs, canonical } of fixture.widths) {
    assert.ok(inputs.some((value) => /[\uff66-\uff9f]/u.test(value)));
    for (const value of inputs) {
      assert.equal(normalizeKana(value), canonical);
      assert.equal(checkReading(written, value, "family").verdict, "known");
    }
  }

  for (const { written, kind, readings } of fixture.ambiguousReadings) {
    assert.ok(new Set(readings).size >= 2);
    for (const reading of readings) assert.equal(checkReading(written, reading, kind).verdict, "known");
  }

  const { input, expected } = fixture.sortOrder;
  assert.notDeepEqual(input.map((row) => row.written), expected);
  assert.deepEqual(sortByReading(input, (row) => row.reading).map((row) => row.written), expected);
});
