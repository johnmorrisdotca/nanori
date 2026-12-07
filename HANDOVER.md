# Handover: nanori

Where the package stands, for whoever picks it up next. Updated 2026-12-07 (third session: the fixes from the independent pre-release review).

## Waiting on the owner

- **The first release, one command:** `bash ~/Projects/handoffs/nanori-first-release-2026-12-07.sh`. It checks the tree and `pnpm check`, creates the public repository `johnmorrisdotca/nanori` (description and the 20 topics below), turns on Pages, pushes `main`, protects it (no force push, no deletion, admins included), waits for CI, publishes 0.1.0 from the Mac (npm login in the browser if needed), sets the trusted publisher (`release.yml`) and pushes `v0.1.0`, whose Release run makes the GitHub release. `DRY=1` changes nothing; the dry run passed again on 2026-12-07 after the review fixes landed on `main`. Safe to run twice. Its log is beside it.
- **The name** stays `@johnmorrisdotca/nanori` unless the owner says otherwise (`pnpm rename <new-name>`).
- **JMnedict (CC BY-SA 4.0)** is only in the opt-in `/jmnedict` entry; the main import and `/full` are MIT code with CC0 Wikidata and Unicode-licensed Unihan data. Kept for 0.1.0: the EDRDG licence asks a software package to carry copies of the documentation and licence files, and `LICENSES/EDRDG/` now does (the licence page, the JMnedict documentation page and the file's DTD, unchanged, refreshed by `pnpm data`; the package check fails without them). A separate dictionary package is backlog item 9 and needs a name, which is the owner's call.
- **Given names after 2010.** No source free to reuse exists (searched 2026-12-07: rankings, city data, government statistics, academic datasets; `docs/provenance.md`). Reiwa children take the 2000s' names; `widen: false` refuses instead. Asking a ranking's owner for permission is the owner's call.

## Done

- **Data** (from `~/Projects/backups/nanori/2026-12-06-sources`, plus two Wikidata files read 2026-12-07): 152,024 people, 9,234 family names, 14,553 given names (after the review's data rules). Main import: 2,000 family names (81.3% of the people whose family name is kept, 76.1% of all) and 3,023 given names; `/full` all.
- **Splits**: verb and adjective stems (落合 おち.あい), old-form readings (冨 from 富), no piece starting with a small kana, a guess only beside full readings, readings learnt only from clean splits; jukujikun (明日香, 長谷川, 服部) read whole. `test/splits.test.ts`: 115 names, first version 16 wrong, now 0.
- **Era fit**: a given name counts for a decade only with two bearers near it and 15% of its use there; birth years only from those decades; thin years widen to 2,000 people and favour the newest names. Off-era people outside Reiwa on a seeded 500: 41 of 420 before, 6 now. Reiwa: 136 and 156 different names per 200 boys and girls, instead of 13 and 20.
- **Pen and stage names**: 1,348 people with a recorded birth name or pseudonym left out. **Gender**: Wikidata given-name items settle ties; names borne equally are given only to "unisex" (206 were given to men).
- **Japanese review** of fresh people: first version 78 of 100; now 188 of 200, then 192 of 200 after the fixes. Demo words reviewed (tab 変わった名前 kawatta namae, "unusual names"; 男女兼用 danjo ken'yō, "unisex"); 12 Japanese guides reviewed and fixed.
- **Family shape**: `scripts/check-standard.mjs` prints ok (docs site of 254 pages in English and Japanese, embed page and panel, page frame, 12 tested usages, CI, Pages and tag-triggered release workflows, README pictures, CHANGELOG 0.1.0). `pnpm refresh` runs the monthly source refresh by hand.
- **Keywords**: 105, a superset of the honest terms of the npm, PyPI and RubyGems name packages (`test/keywords.test.ts`); brand names and missing features left out.
- **Checks**: `pnpm check` (61 tests, sizes), `pnpm test:demo` (10 browser tests), `pnpm test:usage` (12 ways) all pass.
- Screenshots: `~/Projects/handoffs/nanori-2026-12-07/` (demo phone and desk, light and dark; docs home, a guide, Japanese docs on a phone).

- **Third session (review fixes)**, all with tests in `test/regressions.test.ts`: exact era days (`ERAS` now gives first and last day; Reiwa through `today`), birth dates always inside the span and not after `today`, `RangeError` for fractional years, ranges after today and impossible days; a `Date` read in Japan time; options checked before the cache; a stream's seed fixed; exact `femaleShare`; `unique: "written"`; `splitName` reports `reading: "mismatch"` and abstains on non-Japanese text; `checkReading` "invalid"; `ruby` escapes its separator; サリー Sarī/SARI, せのお Senoo, ゝゞ, half-width lookups, separate voicing marks; passport order family first; unisex children; JMnedict multi-kind entries (かおる Kaoru male and female). The famous-name guard (`avoidFamous`, default on; `exclude`) then covered 8,402 living people with Wikipedia articles in ten or more languages: 3,668 names the main import could make and 2,641 more in `/full`, stored as 20-bit hashes (7.4 KB and 5.6 KB); no measurable speed cost (10,000 people about 30 to 40 ms either way). Data rules: art-school family names (清元 Kiyomoto) left out, the given names of 668 painters, calligraphers and potters born before 1912 (art names, 五雲 Goun) not counted, three more stage-name occupations, 40 thin names' sex slips (夏花 Kahana now female).
- **The review's own screen** (300 `/full` people, seeds `<era>-<gender>-<0..19>`, today 2026-12-07): 280 of 300 pass (was 269), Reiwa 41 of 60 (was 39); wrong-era dates 0 (was 11). The 20 left are all "weak fit": 19 Reiwa (the screen counts bearers born within 15 years of a 2019 to 2026 birth, and the data has 38 such people) and one Meiji. Stronger recency weighting was tried (283 of 300) but cut the main import's Reiwa variety by a third, so it was not kept.

## Still wrong or open

- Art names (号 gō) of poets, and of artists Wikidata does not mark with an art occupation, can still come up.
- The famous-name guard misses people with articles in fewer than 12 languages (鈴木 愛 Suzuki Ai, the golfer, has two); a lower bar does not fit the main import's size budget. `exclude` covers a caller's own list.
- **The main import has a 320,000-byte budget** (312,000 for `person()` alone). The 0.2 backlog work raised `FAMOUS_LINKS` from 10 to 12 to fit it. The guard now covers 6,897 people and 3,071 possible full names in the main import, plus 2,142 in `/full`.
- Weak era fits in Reiwa are a data limit, not a rule bug (see the screen above); backlog item 10.
- 和郎 read わろう (warō) is in the data because five people in Wikidata carry it; the reviewer doubts it.
- Reiwa names are the 2000s' names: plausible, but a few read as a generation older (圭悟 Keigo, 俊輔 Shunsuke).
- The macOS and Windows CI jobs and the Pages deploy have not run yet (no remote until the release script runs).
- `pnpm refresh` has not been run against a new day of live Wikidata yet (it was run on the 2026-12-06 folder: no change).
- On a phone the demo shows the names first and the choices below them (by design); the tab row now wraps.

## Backlog: the independent review's ten improvements, ranked by value against cost

Copied from the review of 2026-12-07 (`~/Library/CloudStorage/Dropbox/Projects/Handoff/nanori/review/nanori-review-2026-12-07.md`, section 7). Status and scope of each item.

1. **Date validation, exact era bounds, exact batch quotas, with the reproductions as tests** (small). Done in the third session (`test/regressions.test.ts`).
2. **Named romanization profiles with official passport fixtures; canonical kana normalisation across conversion, sorting and lookup** (medium). Done. Four named profiles and official passport fixtures. One canonical kana function is shared by conversion, sorting and reading lookups.
3. **Split candidates with evidence and an explicit abstention; benchmark against npm's `seimei`** (medium). Done. `splitNameCandidates` returns ranked boundaries, bearer counts, space and furigana evidence, and a reason when it abstains. `scripts/benchmark-splits.ts` compares both outcomes and elapsed time with seimei 1.1.1.
4. **Pin date and dataset version in fixture recipes; let faker callers pass their own seeded random** (small). Done. Recipes save `today` and the generated `DATASET_VERSION`. `personStream` and `fakerPerson` accept caller-provided random functions.
5. **Uniqueness by written name, reading or both; caller exclusions; a public-demo preset** (small to medium). Mostly done: `unique: "written"`, `exclude`, and the famous-name guard on by default; a preset is sugar.
6. **Audit low-support rows with a Japanese reader; keep sourced corrections outside the generated files** (medium). Worth doing before 0.2: start from the sex-slip list (`NANORI_DIAG`), 和郎 わろう (warō), and the art-name rule's leftovers.
7. **Make the `nihon-name-generator` migration testable against its 1.0.0 contract** (small to medium). Done. `test/legacy.test.ts` checks the documented six functions in both entries. The 1.0.0 tarball did not ship its advertised declarations; the tests use the published README and implementation.
8. **Opt-in fixture bundles for Japanese forms (rare kanji, widths, ambiguous readings, sort order)** (medium). Done. `/fixtures` exposes four form-test bundles built on `edgeCases()` and the core names, with a dataset fingerprint.
9. **Distribute JMnedict as a separate package and benchmark its first lookup** (medium). Recommended for 0.2: it keeps the 4 MB dictionary and the CC BY-SA review out of every install; needs a new package name, which is the owner's call.
10. **Permission for recent birth-name counts; validate era and regional weights against independent samples** (high). The only real fix for Reiwa realism; asking a ranking's owner is the owner's call.

## GitHub topics (20)

japanese, japanese-names, name-generator, japanese-name-generator, kanji, furigana, romaji, hepburn, hiragana, katakana, fake-data, test-data, mock-data, faker, seed-data, name-parser, typescript, wikidata, jmnedict, i18n

## How to rebuild

```sh
pnpm refresh       # by hand, about monthly: fetch today's sources to ~/Projects/backups/nanori/<day>-sources and rebuild everything
pnpm data          # rebuild from the newest sources folder: data, quality, coverage, Japanese strings
pnpm check         # the gate; then pnpm test:demo and pnpm test:usage
pnpm dev           # the demo on 8950
pnpm screenshots   # README pictures, port 8952
```
