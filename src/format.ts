/** Writing a person's name out: order, script, honorifics, furigana as ruby HTML, and rows for CSV, JSON and SQL. */
import { ruby as renderRuby } from "@johnmorrisdotca/kazoku-ui/ruby";
import type { NamePart, Person } from "./types.ts";

/**
 * Which way a name is written: kanji, hiragana, katakana, half-width katakana, Hepburn romaji, plain ASCII or passport style.
 *
 * @example
 * ```ts
 * import { formatName, person, type Script } from "@johnmorrisdotca/nanori";
 *
 * const script: Script = "katakana";
 * console.log(formatName(person({ seed: "a" }), { script }));
 * ```
 */
export type Script = "kanji" | "hiragana" | "katakana" | "halfWidthKatakana" | "romaji" | "ascii" | "passport";

/**
 * A title after a name: san (さん), sama (様), kun (君), chan (ちゃん), sensei (先生), senpai (先輩) or dono (殿).
 *
 * @example
 * ```ts
 * import { formatName, person, type Honorific } from "@johnmorrisdotca/nanori";
 *
 * const honorific: Honorific = "sama";
 * console.log(formatName(person({ seed: "a" }), { part: "family", honorific }));
 * ```
 */
export type Honorific = "san" | "sama" | "kun" | "chan" | "sensei" | "senpai" | "dono";

const HONORIFIC: Record<Honorific, { ja: string; romaji: string }> = {
  san: { ja: "さん", romaji: "san" },
  sama: { ja: "様", romaji: "sama" },
  kun: { ja: "君", romaji: "kun" },
  chan: { ja: "ちゃん", romaji: "chan" },
  sensei: { ja: "先生", romaji: "sensei" },
  senpai: { ja: "先輩", romaji: "senpai" },
  dono: { ja: "殿", romaji: "dono" },
};

/**
 * Options for `formatName`: the order, the script, a title, which part of the name and what goes between.
 *
 * @example
 * ```ts
 * import { formatName, person, type FormatOptions } from "@johnmorrisdotca/nanori";
 *
 * const options: FormatOptions = { script: "romaji", order: "western" };
 * console.log(formatName(person({ seed: "a" }), options));
 * ```
 */
export interface FormatOptions {
  /** "japanese" puts the family name first (佐藤 一郎, SATO ICHIRO), "western" the given name first (Ichirō Satō). Default: family first for Japanese scripts and passport, given first for romaji and ascii. */
  order?: "japanese" | "western";
  /** Which script. Default "kanji". */
  script?: Script;
  /** A title after the name: さん (san), 様 (sama), 君 (kun), ちゃん (chan), 先生 (sensei), 先輩 (senpai), 殿 (dono). */
  honorific?: Honorific;
  /** Only the family name or only the given name with the honorific, as people are usually addressed (佐藤さん). Default "full". */
  part?: "full" | "family" | "given";
  /** What goes between the two names. Default a space (" "); use "\u3000" for a full-width space or "" for none. */
  separator?: string;
}

const SCRIPTS: readonly Script[] = ["kanji", "hiragana", "katakana", "halfWidthKatakana", "romaji", "ascii", "passport"];
const isRoman = (script: Script) => script === "romaji" || script === "ascii" || script === "passport";
// a passport, and `name.passport`, put the family name first
const givenFirst = (script: Script) => script === "romaji" || script === "ascii";

/**
 * A person's name as text, in the order, script and with the title asked for.
 *
 * @param person A person, or anything with a `family` and a `given` name.
 * @param options The `order`, `script`, `honorific`, `part` and `separator`.
 * @returns The name as one string.
 * @example
 * ```ts
 * import { formatName, person } from "@johnmorrisdotca/nanori";
 *
 * const p = person({ seed: "a", today: "2026-12-07" });
 * console.log(formatName(p), formatName(p, { script: "romaji" }), formatName(p, { part: "family", honorific: "san" }));
 * ```
 */
export function formatName(person: Pick<Person, "family" | "given">, options: FormatOptions = {}): string {
  const script = options.script ?? "kanji";
  const order = options.order ?? (givenFirst(script) ? "western" : "japanese");
  if (!SCRIPTS.includes(script)) throw new RangeError(`nanori: unknown script "${script}"; use ${SCRIPTS.join(", ")}`);
  const family = person.family[script];
  const given = person.given[script];
  const part = options.part ?? "full";
  const sep = options.separator ?? " ";
  let text = part === "family" ? family : part === "given" ? given : order === "japanese" ? `${family}${sep}${given}` : `${given}${sep}${family}`;
  if (options.honorific) {
    // "constructor" is no title: only the table's own words count
    const h = Object.hasOwn(HONORIFIC, options.honorific) ? HONORIFIC[options.honorific] : undefined;
    if (!h) throw new RangeError(`nanori: unknown honorific "${options.honorific}"; use ${Object.keys(HONORIFIC).join(", ")}`);
    text = isRoman(script) ? `${text}-${script === "passport" ? h.romaji.toUpperCase() : h.romaji}` : `${text}${script === "kanji" ? h.ja : script === "katakana" || script === "halfWidthKatakana" ? h.ja.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60)) : h.ja === "様" ? "さま" : h.ja === "君" ? "くん" : h.ja === "先生" ? "せんせい" : h.ja === "先輩" ? "せんぱい" : h.ja === "殿" ? "どの" : h.ja}`;
  }
  return text;
}

const escapeHtml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * A name with furigana as HTML ruby: each kanji over its own reading when the split is known, otherwise the whole reading over the whole name. Kana are left bare.
 *
 * @param name A family name, a given name, or a person.
 * @param options `kana` (`"hiragana"` or `"katakana"`) for the readings, and `separator` between the two names of a person, as text (it is escaped too).
 * @returns HTML text, escaped, to put inside a page.
 * @example
 * ```ts
 * import { person, ruby } from "@johnmorrisdotca/nanori";
 *
 * const p = person({ seed: "a", today: "2026-12-07" });
 * console.log(ruby(p.family));
 * console.log(ruby(p, { kana: "katakana" }));
 * ```
 */
export function ruby(name: NamePart | Pick<Person, "family" | "given">, options: { kana?: "hiragana" | "katakana"; separator?: string } = {}): string {
  if ("family" in name) return `${ruby(name.family, options)}${escapeHtml(options.separator ?? " ")}${ruby(name.given, options)}`;
  if (options.kana !== "katakana") return renderRuby(name.kanji, name.hiragana, name.parts);
  const katakana = (reading: string) => reading.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));
  const parts = name.parts.map(({ char, reading }) => ({ char, reading: reading === null ? null : katakana(reading) }));
  return renderRuby(name.kanji, katakana(name.hiragana), parts);
}

/**
 * One flat row of a person, ready for a table, a CSV file or a database. The `_kana` columns are katakana, as forms ask for フリガナ.
 *
 * @example
 * ```ts
 * import { person, toRows, type PersonRow } from "@johnmorrisdotca/nanori";
 *
 * const row: PersonRow = toRows([person({ seed: "a", today: "2026-12-07" })])[0]!;
 * console.log(row.family_kanji, row.family_kana, row.birth_date);
 * ```
 */
export interface PersonRow {
  family_kanji: string;
  given_kanji: string;
  family_kana: string;
  given_kana: string;
  family_hiragana: string;
  given_hiragana: string;
  family_romaji: string;
  given_romaji: string;
  family_ascii: string;
  given_ascii: string;
  family_passport: string;
  given_passport: string;
  gender: string;
  birth_date: string;
  age: number;
}

/**
 * People as flat rows, with katakana in the `_kana` columns.
 *
 * @param people The people to flatten.
 * @returns One `PersonRow` for each person.
 * @example
 * ```ts
 * import { people, toRows } from "@johnmorrisdotca/nanori";
 *
 * const rows = toRows(people({ count: 2, seed: "a", today: "2026-12-07" }));
 * console.log(rows.map((r) => [r.family_kanji, r.given_romaji]));
 * ```
 */
export function toRows(people: readonly Person[]): PersonRow[] {
  return people.map((p) => ({
    family_kanji: p.family.kanji,
    given_kanji: p.given.kanji,
    family_kana: p.family.katakana,
    given_kana: p.given.katakana,
    family_hiragana: p.family.hiragana,
    given_hiragana: p.given.hiragana,
    family_romaji: p.family.romaji,
    given_romaji: p.given.romaji,
    family_ascii: p.family.ascii,
    given_ascii: p.given.ascii,
    family_passport: p.family.passport,
    given_passport: p.given.passport,
    gender: p.gender,
    birth_date: p.birthDate,
    age: p.age,
  }));
}

const csvCell = (v: string | number) => (/[",\n\r]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));

/**
 * People as CSV: UTF-8, a header row and CRLF line ends, as spreadsheets expect.
 *
 * @param people The people to write.
 * @param options `columns` picks and orders the columns.
 * @returns The CSV text.
 * @example
 * ```ts
 * import { people, toCSV } from "@johnmorrisdotca/nanori";
 *
 * const csv = toCSV(people({ count: 2, seed: "a", today: "2026-12-07" }), { columns: ["family_kanji", "given_kanji", "birth_date"] });
 * console.log(csv);
 * ```
 */
export function toCSV(people: readonly Person[], options: { columns?: Array<keyof PersonRow> } = {}): string {
  const rows = toRows(people);
  const columns = options.columns ?? COLUMNS;
  checkColumns(columns);
  return [columns.join(","), ...rows.map((r) => columns.map((c) => csvCell(r[c])).join(","))].join("\r\n") + "\r\n";
}

/**
 * People as JSON text: the flat rows, or the whole objects with `full: true`.
 *
 * @param people The people to write.
 * @param options `full` for the whole objects, `indent` for the spaces (2 by default).
 * @returns The JSON text.
 * @example
 * ```ts
 * import { people, toJSON } from "@johnmorrisdotca/nanori";
 *
 * const json = toJSON(people({ count: 1, seed: "a", today: "2026-12-07" }), { indent: 0 });
 * console.log(json.slice(0, 80));
 * ```
 */
export function toJSON(people: readonly Person[], options: { full?: boolean; indent?: number } = {}): string {
  return JSON.stringify(options.full ? people : toRows(people), null, options.indent ?? 2);
}

/**
 * People as one SQL INSERT statement, with standard quoting.
 *
 * @param people The people to write.
 * @param options `table` ("people" by default; a plain SQL name or a `RangeError`) and `columns`.
 * @returns The statement, or an empty string when there are no people.
 * @example
 * ```ts
 * import { people, toSQL } from "@johnmorrisdotca/nanori";
 *
 * const sql = toSQL(people({ count: 2, seed: "a", today: "2026-12-07" }), { table: "users", columns: ["family_kanji", "given_kanji", "gender"] });
 * console.log(sql);
 * ```
 */
export function toSQL(people: readonly Person[], options: { table?: string; columns?: Array<keyof PersonRow> } = {}): string {
  const table = options.table ?? "people";
  if (!/^[A-Za-z_][A-Za-z0-9_.]*$/.test(table)) throw new RangeError(`nanori: table must be a plain SQL name; got "${table}"`);
  const rows = toRows(people);
  const columns = options.columns ?? COLUMNS;
  checkColumns(columns);
  if (!rows.length) return "";
  if (!columns.length) throw new RangeError("nanori: columns is empty; name at least one");
  const value = (v: string | number) => (typeof v === "number" ? String(v) : `'${v.replace(/'/g, "''")}'`);
  return `INSERT INTO ${table} (${columns.join(", ")}) VALUES\n${rows.map((r) => `  (${columns.map((c) => value(r[c])).join(", ")})`).join(",\n")};\n`;
}

const blank: NamePart = { kind: "family", kanji: "", hiragana: "", katakana: "", halfWidthKatakana: "", romaji: "", ascii: "", passport: "", parts: [], themes: [], count: 0 };
const placeholder: Person = { family: blank, given: { ...blank, kind: "given", gender: "male", maleShare: 1 }, gender: "male", name: { kanji: "", hiragana: "", katakana: "", halfWidthKatakana: "", romaji: "", ascii: "", passport: "" }, birthDate: "", birthYear: 0, age: 0 };
const COLUMNS = Object.keys(toRows([placeholder])[0]!) as Array<keyof PersonRow>;

function checkColumns(columns: ReadonlyArray<keyof PersonRow>): void {
  const unknown = columns.find((c) => !COLUMNS.includes(c));
  if (unknown !== undefined) throw new RangeError(`nanori: unknown column "${unknown}"; use ${COLUMNS.join(", ")}`);
}
