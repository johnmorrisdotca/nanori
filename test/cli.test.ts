import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { test, vi } from "vitest";
import { people, toRows } from "../src/index.ts";

async function runCli(...args: string[]) {
  const stdout = vi.fn<(text: string) => void>();
  const stderr = vi.fn<(text: string) => void>();
  const exit = vi.fn<(status: number) => void>();
  vi.resetModules();
  vi.doMock("node:process", () => ({
    default: {
      argv: ["node", "nanori", ...args],
      stdout: { write: stdout, on: vi.fn() },
      stderr: { write: stderr },
      exit,
    },
  }));
  try {
    await import("../src/cli.ts");
    await vi.waitFor(() => assert.equal(stdout.mock.calls.length + stderr.mock.calls.length, 1));
    return { out: stdout.mock.calls[0]?.[0] ?? "", error: stderr.mock.calls[0]?.[0] ?? "", status: exit.mock.calls[0]?.[0] ?? 0 };
  } finally {
    vi.doUnmock("node:process");
  }
}

test("CLI flags replay the public API's rows, in argument and equals form", async () => {
  const result = await runCli("--count=2", "--seed", "demo", "--today", "2026-12-07", "--format=json");
  assert.equal(result.status, 0);
  assert.equal(result.error, "");
  assert.deepEqual(JSON.parse(result.out), toRows(people({ count: 2, seed: "demo", today: "2026-12-07" })));
});

test("the full CLI filters the names and preserves the requested decade and format", async () => {
  const { out, status } = await runCli(
    "--full", "--count", "3", "--seed=fixtures", "--today=2026-12-07", "--gender", "female",
    "--decade", "1980", "--rarity=mixed", "--region", "kanto", "--unique-written", "--allow-famous", "--format", "csv",
  );
  assert.equal(status, 0);
  const [header, ...lines] = out.trimEnd().split("\r\n");
  assert.ok(header?.includes("birth_date"));
  assert.equal(lines.length, 3);
  assert.equal(new Set(lines.map((line) => line.split(",").slice(0, 2).join(","))).size, 3);
  for (const line of lines) assert.match(line, /,female,198\d-\d{2}-\d{2},\d+$/);
});

test("the default table shows both name scripts, and SQL uses the date range of the era", async () => {
  const table = await runCli("--count=1", "--seed=demo", "--today=2026-12-07");
  assert.equal(table.status, 0);
  assert.match(table.out, /^name +furigana +romaji.*\n永野 貴子 +ナガノ タカコ +Nagano Takako/m);

  const sql = await runCli("--count=1", "--era=reiwa", "--today=2019-05-01", "--format=sql", "--seed=x");
  assert.equal(sql.status, 0);
  assert.match(sql.out, /^INSERT INTO people \(/);
  assert.match(sql.out, /'2019-05-01', 0\);\n$/);
});

test.each([
  [["--help"], /nanori split <full name>/],
  [["ways", "Kiyoshi"], /清\s+きよし\s+Kiyoshi/],
  [["readings", "林"], /はやし\s+Hayashi/],
  [["split", "山田", "太郎"], /"family": "山田",\n\s+"given": "太郎"/],
  [["romaji", "じゅんいち"], /^Jun'ichi {2}Jun'ichi {2}JUNICHI\n$/],
  [["edge"], /^case +name +kana +romaji/m],
  [["stats"], /"familyNames": [1-9]\d+/],
] as const)("CLI command %j writes its documented output", async (args, pattern) => {
  const { out, error, status } = await runCli(...args);
  assert.equal(status, 0);
  assert.equal(error, "");
  assert.match(out, pattern);
});

test.each([
  [["unknown"], /unknown command "unknown"/],
  [["--format=yaml"], /format must be table, csv, json or sql/],
  [["--count=-1"], /count must be a whole number/],
  [["--count"], /--count needs a value/],
  [["--seed", "--full"], /--seed needs a value/],
] as const)("CLI command %j exits unsuccessfully and explains the error", async (args, pattern) => {
  const { out, error, status } = await runCli(...args);
  assert.equal(status, 1);
  assert.equal(out, "");
  assert.match(error, pattern);
});

test("a seed with = in it is kept whole", async () => {
  const { out } = await runCli("--count=3", "--seed=a=b", "--today=2026-12-07", "--format=json");
  assert.deepEqual(JSON.parse(out), toRows(people({ count: 3, seed: "a=b", today: "2026-12-07" })));
});

test("a reader that stops early ends the command quietly", async () => {
  const child = spawn(process.execPath, ["src/cli.ts", "--count", "5000"], { stdio: ["ignore", "pipe", "pipe"] });
  let error = "";
  child.stderr.on("data", (chunk: Buffer) => (error += String(chunk)));
  child.stdout.once("data", () => child.stdout.destroy());
  const status = await new Promise((done) => child.on("close", done));
  assert.equal(error, "");
  assert.equal(status, 0);
});
