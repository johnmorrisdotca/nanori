/** Optional test vectors for Japanese name fields. */
import { DATASET_VERSION, edgeCases, readingsOf, toStandardForms } from "./index.ts";

/**
 * Cases from Nanori's real-name dataset, with the input and expected result for each form behavior.
 *
 * @example
 * ```ts
 * import { formFixtures, type FormFixtures } from "@johnmorrisdotca/nanori/fixtures";
 *
 * const fixture: FormFixtures = formFixtures();
 * console.log(fixture.datasetVersion, fixture.widths[0]?.canonical);
 * ```
 */
export interface FormFixtures {
  /** The dataset fingerprint to record with saved vectors. */
  datasetVersion: string;
  /** Family names containing unusual kanji, with their original spelling and standard form. */
  rareKanji: Array<{ written: string; reading: string; standard: string }>;
  /** Full- and half-width furigana, including separate voicing marks and their canonical hiragana. */
  widths: Array<{ written: string; inputs: string[]; canonical: string }>;
  /** Distinct readings of one spelling in the indicated name field. */
  ambiguousReadings: Array<{ written: string; kind: "family" | "given"; readings: string[] }>;
  /** An unsorted set of surnames and the expected sequence of written names in gojūon order. */
  sortOrder: { input: Array<{ written: string; reading: string }>; expected: string[] };
}

/**
 * Returns fresh fixture bundles for rare kanji, mixed-width furigana, ambiguous readings and sorting.
 *
 * @returns A `FormFixtures` object built from `edgeCases` and names in the main dataset.
 * @example
 * ```ts
 * import { sortByReading } from "@johnmorrisdotca/nanori/kana";
 * import { formFixtures } from "@johnmorrisdotca/nanori/fixtures";
 *
 * const { sortOrder } = formFixtures();
 * const actual = sortByReading(sortOrder.input, (row) => row.reading).map((row) => row.written);
 * console.log(actual.join() === sortOrder.expected.join());
 * ```
 */
export function formFixtures(): FormFixtures {
  const rare = new Map(
    edgeCases()
      .filter(({ name }) => name.kind === "family" && name.parts.some((p) => p.list === "other"))
      .map(({ name }) => [name.kanji, name.hiragana]),
  );
  for (const written of ["髙橋", "山﨑", "渡邊"]) {
    const match = readingsOf(written, { kind: "family" })[0];
    if (match) rare.set(written, match.hiragana);
  }
  return {
    datasetVersion: DATASET_VERSION,
    rareKanji: [...rare].map(([written, reading]) => ({ written, reading, standard: toStandardForms(written) })),
    widths: [
      { written: "鈴木", inputs: ["スズキ", "ｽｽﾞｷ", "スス\u3099キ", "スス゛キ"], canonical: "すずき" },
      { written: "服部", inputs: ["ハットリ", "ﾊｯﾄﾘ", "はットリ"], canonical: "はっとり" },
    ],
    ambiguousReadings: (["中島", "哲"] as const).map((written) => {
      const kind = written === "中島" ? "family" : "given";
      const readings = readingsOf(written, { kind }).map((name) => name.hiragana);
      return { written, kind, readings };
    }),
    sortOrder: {
      input: [
        { written: "長野", reading: "ナガノ" },
        { written: "阪田", reading: "ｻｶﾀ" },
        { written: "服部", reading: "ﾊｯﾄﾘ" },
        { written: "太田", reading: "オータ" },
        { written: "中野", reading: "なかの" },
        { written: "坂田", reading: "さかた" },
        { written: "阿部", reading: "あべ" },
      ],
      expected: ["阿部", "太田", "阪田", "坂田", "中野", "長野", "服部"],
    },
  };
}
