/** Writing a person's name out: order, script, honorifics, furigana as ruby HTML, and rows for CSV, JSON and SQL. */
import type { NamePart, Person } from "./types.ts";

/** Which way a name is written. */
export type Script = "kanji" | "hiragana" | "katakana" | "halfWidthKatakana" | "romaji" | "ascii" | "passport";

/** A title after a name. */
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

/** Options for `formatName`. */
export interface FormatOptions {
  /** "japanese" puts the family name first (佐藤 一郎), "western" the given name first (Ichirō Satō). Default: Japanese for Japanese scripts, Western for romaji. */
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

const isRoman = (script: Script) => script === "romaji" || script === "ascii" || script === "passport";

/** A person's name as text, in the order, script and with the title asked for. */
export function formatName(person: Pick<Person, "family" | "given">, options: FormatOptions = {}): string {
  const script = options.script ?? "kanji";
  const order = options.order ?? (isRoman(script) ? "western" : "japanese");
  const family = person.family[script];
  const given = person.given[script];
  const part = options.part ?? "full";
  const sep = options.separator ?? " ";
  let text = part === "family" ? family : part === "given" ? given : order === "japanese" ? `${family}${sep}${given}` : `${given}${sep}${family}`;
  if (options.honorific) {
    const h = HONORIFIC[options.honorific];
    if (!h) throw new RangeError(`nanori: unknown honorific "${options.honorific}"; use ${Object.keys(HONORIFIC).join(", ")}`);
    text = isRoman(script) ? `${text}-${script === "passport" ? h.romaji.toUpperCase() : h.romaji}` : `${text}${script === "kanji" ? h.ja : script === "katakana" || script === "halfWidthKatakana" ? h.ja.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60)) : h.ja === "様" ? "さま" : h.ja === "君" ? "くん" : h.ja === "先生" ? "せんせい" : h.ja === "先輩" ? "せんぱい" : h.ja === "殿" ? "どの" : h.ja}`;
  }
  return text;
}

const escapeHtml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * A name with furigana as HTML ruby: each kanji over its own reading when the split is known (<ruby>佐<rt>さ</rt>藤<rt>とう</rt></ruby>),
 * otherwise the whole reading over the whole name. Kana are left bare. `kana: "katakana"` writes the readings in katakana.
 */
export function ruby(name: NamePart | Pick<Person, "family" | "given">, options: { kana?: "hiragana" | "katakana"; separator?: string } = {}): string {
  if ("family" in name) return `${ruby(name.family, options)}${options.separator ?? " "}${ruby(name.given, options)}`;
  const kata = options.kana === "katakana";
  const conv = (s: string) => (kata ? s.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60)) : s);
  if (name.parts.every((p) => p.reading !== null)) {
    let out = "";
    let open = false;
    for (const p of name.parts) {
      const isKana = /^[ぁ-ゖァ-ヺー]$/.test(p.char);
      if (isKana) {
        if (open) out += "</ruby>";
        open = false;
        out += escapeHtml(p.char);
      } else {
        if (!open) out += "<ruby>";
        open = true;
        out += `${escapeHtml(p.char)}<rt>${escapeHtml(conv(p.reading!))}</rt>`;
      }
    }
    return open ? `${out}</ruby>` : out;
  }
  return `<ruby>${escapeHtml(name.kanji)}<rt>${escapeHtml(conv(name.hiragana))}</rt></ruby>`;
}

/** One flat row of a person, ready for a table, a CSV file or a database. */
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

/** People as flat rows (katakana in the `_kana` columns, as forms ask for フリガナ). */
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

/** People as CSV (UTF-8, a header row, CRLF line ends as spreadsheets expect). `columns` picks and orders the columns. */
export function toCSV(people: readonly Person[], options: { columns?: Array<keyof PersonRow> } = {}): string {
  const rows = toRows(people);
  const columns = options.columns ?? (Object.keys(rows[0] ?? toRows([placeholder])[0]!) as Array<keyof PersonRow>);
  return [columns.join(","), ...rows.map((r) => columns.map((c) => csvCell(r[c])).join(","))].join("\r\n") + "\r\n";
}

/** People as JSON text: the flat rows, or the whole objects with `full: true`. */
export function toJSON(people: readonly Person[], options: { full?: boolean; indent?: number } = {}): string {
  return JSON.stringify(options.full ? people : toRows(people), null, options.indent ?? 2);
}

/** People as one SQL INSERT statement, with standard quoting. `table` defaults to "people". */
export function toSQL(people: readonly Person[], options: { table?: string; columns?: Array<keyof PersonRow> } = {}): string {
  const table = options.table ?? "people";
  if (!/^[A-Za-z_][A-Za-z0-9_.]*$/.test(table)) throw new RangeError(`nanori: table must be a plain SQL name; got "${table}"`);
  const rows = toRows(people);
  if (!rows.length) return "";
  const columns = options.columns ?? (Object.keys(rows[0]!) as Array<keyof PersonRow>);
  const value = (v: string | number) => (typeof v === "number" ? String(v) : `'${v.replace(/'/g, "''")}'`);
  return `INSERT INTO ${table} (${columns.join(", ")}) VALUES\n${rows.map((r) => `  (${columns.map((c) => value(r[c])).join(", ")})`).join(",\n")};\n`;
}

const blank: NamePart = { kind: "family", kanji: "", hiragana: "", katakana: "", halfWidthKatakana: "", romaji: "", ascii: "", passport: "", parts: [], themes: [], count: 0 };
const placeholder: Person = { family: blank, given: { ...blank, kind: "given", gender: "male", maleShare: 1 }, gender: "male", name: { kanji: "", hiragana: "", katakana: "", halfWidthKatakana: "", romaji: "", ascii: "", passport: "" }, birthDate: "", birthYear: 0, age: 0 };
