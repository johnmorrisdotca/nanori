import assert from "node:assert/strict";
import { test } from "node:test";
import { splitName, splitNameCandidates } from "../src/index.ts";
import * as full from "../src/full.ts";

test("split candidates include counts, a supplied boundary and reading evidence", () => {
  const known = splitNameCandidates("山田太郎", "ﾔﾏﾀﾞ ﾀﾛｳ");
  assert.equal(known.abstention, null);
  assert.equal(known.best, known.candidates[0]);
  assert.equal(known.best?.reading, "known");
  assert.equal(known.best?.familyReading, "やまだ");
  assert.equal(known.best?.givenReading, "たろう");
  assert.equal(known.best?.evidence.separator, false);
  assert.ok(known.best!.evidence.familyCount > 0 && known.best!.evidence.givenCount > 0);

  const spaced = full.splitNameCandidates("山田　太郎");
  assert.equal(spaced.best?.family, "山田");
  assert.equal(spaced.best?.given, "太郎");
  assert.equal(spaced.best?.evidence.separator, true);
  assert.equal(spaced.best?.confidence, 1);
  assert.equal(spaced.candidates.length, 1);
});

test("ambiguity leaves the alternatives available and furigana can resolve it", () => {
  const result = splitNameCandidates("平松雄");
  assert.equal(result.best, null);
  assert.equal(result.abstention, "ambiguous");
  assert.deepEqual(result.candidates.map(({ family, given }) => [family, given]), [["平松", "雄"], ["平", "松雄"]]);
  for (const candidate of result.candidates) assert.ok(candidate.evidence.familyCount > 0 && candidate.evidence.givenCount > 0);
  const resolved = splitNameCandidates("平松雄", "たいらまつお");
  assert.equal(resolved.abstention, null);
  assert.equal(resolved.best?.family, "平");
  assert.equal(resolved.best?.given, "松雄");
  assert.equal(resolved.best?.reading, "known");
});

test("split analysis abstains on unsupported, incompatible or invalid input", () => {
  const cases = [
    ["山田太郎", "やまだじろう", "reading-mismatch"],
    ["山田太郎", "yamada", "invalid-input"],
    ["A12", undefined, "invalid-input"],
    ["山田龘", undefined, "insufficient-evidence"],
    ["林", undefined, "too-short"],
    ["", undefined, "too-short"],
  ] as const;
  for (const [name, reading, reason] of cases) {
    const analysis = splitNameCandidates(name, reading);
    assert.equal(analysis.best, null);
    assert.equal(analysis.abstention, reason);
  }
  const mismatch = splitNameCandidates("山田太郎", "やまだじろう");
  assert.ok(mismatch.candidates.length > 0);
  assert.ok(mismatch.candidates.every((c) => c.reading === "mismatch" && !c.familyReading && !c.givenReading));
  assert.equal(splitName("山田太郎", "やまだじろう")?.reading, "mismatch");
  assert.equal(splitName("山田龘")?.family, "山田");
});

test("plausible kana for an unattested part does not make it safe to fill a form", () => {
  const name = "原武泰史";
  const reading = "はらたけたいし";
  const core = splitNameCandidates(name, reading);
  assert.equal(core.candidates[0]?.reading, "plausible");
  assert.equal(core.candidates[0]?.evidence.givenCount, 0);
  assert.equal(core.best, null);
  assert.equal(core.abstention, "insufficient-evidence");
  assert.equal(full.splitNameCandidates(name, reading).best?.family, "原武");
});
