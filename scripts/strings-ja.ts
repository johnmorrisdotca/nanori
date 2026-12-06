// Writes docs/strings-ja.md: every Japanese string the demo shows, beside its English, for review.
import { writeFileSync } from "node:fs";
import { WORDS } from "./words.ts";

const cell = (s: string) => s.replace(/\|/g, "\\|");
const rows = Object.keys(WORDS.en).map((key) => `| \`${key}\` | ${cell(WORDS.en[key as keyof typeof WORDS.en])} | ${cell(WORDS.ja[key as keyof typeof WORDS.ja])} |`);
writeFileSync(
  "docs/strings-ja.md",
  `# Japanese strings\n\nEvery string the demo page shows, in English and Japanese, from \`scripts/words.ts\` (written by \`node scripts/strings-ja.ts\`). The names themselves are data, not strings, and are not listed.\n\n| Key | English | Japanese |\n|---|---|---|\n${rows.join("\n")}\n`,
);
console.log(`docs/strings-ja.md: ${rows.length} strings`);
