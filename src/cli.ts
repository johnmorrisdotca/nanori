/** The command line: `npx @johnmorrisdotca/nanori --count 5 --gender female --seed x`. */
/// <reference types="node" />
import process from "node:process";
import * as core from "./index.ts";
import type { Era, GenderOption, Person, Rarity, Region } from "./types.ts";

const HELP = `Realistic Japanese people from real names.

  nanori [options]                 people, as a table
  nanori ways <reading>            every way to write a name (Haruto, はると)
  nanori readings <written>        every reading of a written name (林)
  nanori split <full name>         split 山田太郎 into family and given name
  nanori romaji <kana>             kana to Hepburn romaji
  nanori edge                      real names that are hard for forms
  nanori stats                     what the data holds

Options for people:
  --count <n>          how many (default 10)
  --gender <g>         male, female, unisex or any (default any)
  --era <e>            meiji, taisho, showa, heisei or reiwa
  --decade <yyyy>      born in that decade, such as 1980
  --rarity <r>         common (default), mixed or rare
  --region <r>         hokkaido, tohoku, kanto, chubu, kansai, chugoku, shikoku, kyushu or okinawa
  --seed <text>        the same seed gives the same people
  --today <yyyy-mm-dd> the day ages count to (default today in Japan); with --seed and
                       the same version, the same output every time
  --unique-written     never the same written name twice, whatever the reading
  --allow-famous       allow full names written as a famous living person's
  --format <f>         table (default), csv, json or sql
  --full               use every name, not only the common ones
  --help               this text
`;

const SWITCHES = ["full", "help", "unique-written", "allow-famous"];
const VALUED = ["count", "gender", "era", "decade", "rarity", "region", "seed", "today", "format"];

function args(argv: string[]) {
  const flags: Record<string, string | true> = {};
  const rest: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (a.startsWith("--")) {
      const eq = a.indexOf("=");
      const [key, value] = eq < 0 ? [a.slice(2), undefined] : [a.slice(2, eq), a.slice(eq + 1)];
      if (value !== undefined) flags[key] = value;
      else if (argv[i + 1] !== undefined && !argv[i + 1]!.startsWith("--") && !SWITCHES.includes(key)) flags[key] = argv[++i]!;
      else if (VALUED.includes(key)) throw new Error(`--${key} needs a value; try --help`);
      else flags[key] = true;
    } else rest.push(a);
  }
  return { flags, rest };
}

const width = (s: string) => [...s].reduce((n, ch) => n + (/[ᄀ-ᅟ⺀-꓏가-힣豈-﫿︰-﹏＀-｠￠-￦\u{20000}-\u{3fffd}]/u.test(ch) ? 2 : 1), 0);
const pad = (s: string, n: number) => s + " ".repeat(Math.max(0, n - width(s)));

function table(rows: string[][]): string {
  const widths = rows[0]!.map((_, c) => Math.max(...rows.map((r) => width(r[c] ?? ""))));
  return rows.map((r) => r.map((cell, c) => pad(cell, widths[c]!)).join("  ").trimEnd()).join("\n");
}

async function main() {
  const { flags, rest } = args(process.argv.slice(2));
  if (flags.help) return void process.stdout.write(HELP);
  const api: typeof core = flags.full ? ((await import("./full.ts")) as unknown as typeof core) : core;
  const out = (text: string) => process.stdout.write(text.endsWith("\n") ? text : `${text}\n`);
  const [command, ...words] = rest;
  const text = words.join(" ");
  if (command === "ways") return out(table([["kanji", "kana", "romaji", "kind", "people"], ...api.waysToWrite(text).map((s) => [s.kanji, s.hiragana, s.romaji, s.kind === "given" ? `given (${s.gender})` : "family", String(s.count)])]));
  if (command === "readings") return out(table([["kana", "romaji", "kind", "people"], ...api.readingsOf(text).map((s) => [s.hiragana, s.romaji, s.kind === "given" ? `given (${s.gender})` : "family", String(s.count)])]));
  if (command === "split") return out(JSON.stringify(api.splitName(text), null, 2));
  if (command === "romaji") return out(`${api.capitalize(api.toRomaji(text))}  ${api.capitalize(api.toRomaji(text, "ascii"))}  ${api.toRomaji(text, "passport")}`);
  if (command === "edge") return out(table([["case", "name", "kana", "romaji"], ...api.edgeCases().map((e) => [e.case, e.name.kanji, e.name.hiragana, e.name.romaji])]));
  if (command === "stats") return out(JSON.stringify(api.stats(), null, 2));
  if (command !== undefined) throw new Error(`unknown command "${command}"; try --help`);

  const people: Person[] = api.people({
    count: flags.count === undefined ? 10 : Number(flags.count),
    gender: (flags.gender as GenderOption) ?? "any",
    ...(flags.era ? { era: flags.era as Era } : {}),
    ...(flags.decade ? { decade: Number(flags.decade) } : {}),
    ...(flags.rarity ? { rarity: flags.rarity as Rarity } : {}),
    ...(flags.region ? { region: flags.region as Region } : {}),
    ...(typeof flags.seed === "string" ? { seed: flags.seed } : {}),
    ...(typeof flags.today === "string" ? { today: flags.today } : {}),
    ...(flags["unique-written"] ? { unique: "written" as const } : {}),
    ...(flags["allow-famous"] ? { avoidFamous: false } : {}),
  });
  const format = flags.format ?? "table";
  if (format === "csv") return out(api.toCSV(people));
  if (format === "json") return out(api.toJSON(people));
  if (format === "sql") return out(api.toSQL(people));
  if (format !== "table") throw new Error(`format must be table, csv, json or sql; got "${String(format)}"`);
  out(table([["name", "furigana", "romaji", "gender", "born", "age"], ...people.map((p) => [p.name.kanji, p.name.katakana, p.name.romaji, p.gender, p.birthDate, String(p.age)])]));
}

// `nanori --count 5000 | head` closes the pipe early: that is the reader's choice, not a failure
process.stdout.on("error", (error: NodeJS.ErrnoException) => {
  if (error.code !== "EPIPE" && error.code !== "ENOTCONN") throw error;
  process.exit(0);
});

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});
