# Handover: nanori

Where the package stands, for whoever picks it up next. Updated 2026-12-07 (second session).

## Waiting on the owner

- **The first release, one command:** `bash ~/Projects/handoffs/nanori-first-release-2026-12-07.sh`. It checks the tree and `pnpm check`, creates the public repository `johnmorrisdotca/nanori` (description and the 20 topics below), turns on Pages, pushes `main`, protects it (no force push, no deletion, admins included), waits for CI, publishes 0.1.0 from the Mac (npm login in the browser if needed), sets the trusted publisher (`release.yml`) and pushes `v0.1.0`, whose Release run makes the GitHub release. `DRY=1` changes nothing; the dry run passed on 2026-12-07. Safe to run twice. Its log is beside it.
- **The name** stays `@johnmorrisdotca/nanori` unless the owner says otherwise (`pnpm rename <new-name>`).
- **JMnedict (CC BY-SA 4.0)** is only in the opt-in `/jmnedict` entry; the main import and `/full` are MIT code with CC0 Wikidata and Unicode-licensed Unihan data.
- **Given names after 2010.** No source free to reuse exists (searched 2026-12-07: rankings, city data, government statistics, academic datasets; `docs/provenance.md`). Reiwa children take the 2000s' names; `widen: false` refuses instead. Asking a ranking's owner for permission is the owner's call.

## Done

- **Data** (from `~/Projects/backups/nanori/2026-12-06-sources`, plus two Wikidata files read 2026-12-07): 152,094 people, 9,240 family names, 14,625 given names. Main import: 2,000 family names (81.3% of people) and 3,024 given names; `/full` all.
- **Splits**: verb and adjective stems (落合 おち.あい), old-form readings (冨 from 富), no piece starting with a small kana, a guess only beside full readings, readings learnt only from clean splits; jukujikun (明日香, 長谷川, 服部) read whole. `test/splits.test.ts`: 115 names, first version 16 wrong, now 0.
- **Era fit**: a given name counts for a decade only with two bearers near it and 15% of its use there; birth years only from those decades; thin years widen to 2,000 people and favour the newest names. Off-era people outside Reiwa on a seeded 500: 41 of 420 before, 6 now. Reiwa: 136 and 156 different names per 200 boys and girls, instead of 13 and 20.
- **Pen and stage names**: 1,348 people with a recorded birth name or pseudonym left out. **Gender**: Wikidata given-name items settle ties; names borne equally are given only to "unisex" (206 were given to men).
- **Japanese review** of fresh people: first version 78 of 100; now 188 of 200, then 192 of 200 after the fixes. Demo words reviewed (tab 変わった名前 kawatta namae, "unusual names"; 男女兼用 danjo ken'yō, "unisex"); 12 Japanese guides reviewed and fixed.
- **Family shape**: `scripts/check-standard.mjs` prints ok (docs site of 254 pages in English and Japanese, embed page and panel, page frame, 12 tested usages, CI, Pages and tag-triggered release workflows, README pictures, CHANGELOG 0.1.0). `pnpm refresh` runs the monthly source refresh by hand.
- **Keywords**: 105, a superset of the honest terms of the npm, PyPI and RubyGems name packages (`test/keywords.test.ts`); brand names and missing features left out.
- **Checks**: `pnpm check` (49 tests, sizes), `pnpm test:demo` (10 browser tests), `pnpm test:usage` (12 ways) all pass.
- Screenshots: `~/Projects/handoffs/nanori-2026-12-07/` (demo phone and desk, light and dark; docs home, a guide, Japanese docs on a phone).

## Still wrong or open

- Art names (号 gō) of Meiji painters and poets that Wikidata does not mark (五雲 Goun) still come up now and then.
- A generated full name can match a famous person's (大島 優子 Ōshima Yūko); there is no block list.
- 和郎 read わろう (warō) is in the data because five people in Wikidata carry it; the reviewer doubts it.
- Reiwa names are the 2000s' names: plausible, but a few read as a generation older (圭悟 Keigo, 俊輔 Shunsuke).
- The macOS and Windows CI jobs and the Pages deploy have not run yet (no remote until the release script runs).
- `pnpm refresh` has not been run against a new day of live Wikidata yet (it was run on the 2026-12-06 folder: no change).
- On a phone the demo shows the names first and the choices below them (by design); the tab row now wraps.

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
