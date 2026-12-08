# Notice: the data's licences

The code of this package is under the MIT licence (see [LICENSE](LICENSE)). The data in `src/data/` (and `dist/data/`) comes from the sources below, under their licences, which travel with it. Each data file opens with its source and licence. The texts of the licences are in [LICENSES/](LICENSES).

The published formatter includes the shared furigana renderer from kazoku-ui under the same [MIT licence](LICENSE).

| Entry point | File | Made from | Terms |
| --- | --- | --- | --- |
| `.`, `/full` | `surnames-core`, `surnames-more`, `given-core`, `given-more` | Wikidata: the names of Japanese people with a birth date and a name in kana | CC0 1.0 (no rights reserved) |
| `.`, `/full` | `famous-core`, `famous-more` | Wikidata: which of those people are alive and have Wikipedia articles in 12 or more languages, as hashes of their written full names | CC0 1.0 (no rights reserved) |
| `.`, `/full` | `kanji-core`, `kanji-all`, `lists` | Unihan, of the Unicode Character Database; the name readings from the Wikidata names | Unicode License v3; CC0 1.0 |
| `/jmnedict` | `jmnedict` | JMnedict, of the Electronic Dictionary Research and Development Group (EDRDG) | CC BY-SA 4.0 and the Group's conditions |
| (files) | `LICENSES/EDRDG/` | the Group's licence page, the JMnedict documentation page and the DTD at the head of JMnedict, unchanged | the Group's, as above |
| all | everything else in `src/` | this package | MIT |

Which names are kept (two or more people), how they are counted and split into kanji, and the functions that read them are this package's own work. Nobody named here has reviewed or endorsed this package. No person in the output is real: real family names and real given names are put together at random.

## Wikidata

The names, sexes, birth years and places of birth are read from Wikidata (https://www.wikidata.org) through its query service on 2026-12-06; the recorded birth names and pseudonyms (used to leave pen and stage names out) and the given-name items (whom a name is for) on 2026-12-07; and on 2026-12-07 too, the people whose occupation gives them a stage or school name (now also shamisen players, nihon-buyō dancers and jōruri chanters), the painters, calligraphers and potters (whose given names before 1912 are mostly art names, 号 gō, and are not counted), and which people born from 1916 are alive (no date of death) and how many Wikipedia and other Wikimedia sites have an article on them. Of those with 12 or more, the package keeps only a 20-bit hash of each written full name the data can make, so that generation never gives one; no name, identity or birth date of a living person is shipped. Wikidata's structured data is under CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/; https://www.wikidata.org/wiki/Wikidata:Licensing). No credit is required; it is given here all the same: *Names from Wikidata (CC0).*

## Unihan

Copyright © 1991-2026 Unicode, Inc. The kanji meanings (kDefinition), readings (kJapanese), stroke counts (kTotalStrokes), the jōyō and jinmeiyō marks (kJoyoKanji, kJinmeiyoKanji) and the links between old and new forms (kJapaneseNewVariant, kJapaneseOldVariant, kSemanticVariant, kZVariant) are taken from the Unihan database (https://www.unicode.org/Public/UCD/latest/ucd/Unihan.zip), under the Unicode License v3 (https://www.unicode.org/license.txt), whose text is in [LICENSES/Unicode-3.0.txt](LICENSES/Unicode-3.0.txt). The lists themselves are the Japanese government's: the 常用漢字表 (jōyō kanji table) of the Agency for Cultural Affairs and the 人名用漢字 (jinmeiyō kanji) of the Ministry of Justice's rules for the family register.

## JMnedict (the `/jmnedict` entry only)

JMnedict is the property of the Electronic Dictionary Research and Development Group (https://www.edrdg.org/), used under the Creative Commons Attribution-ShareAlike 4.0 licence (https://creativecommons.org/licenses/by-sa/4.0/) and the Group's conditions (https://www.edrdg.org/edrdg/licence.html, read 2026-12-07). It is described at https://www.edrdg.org/enamdict/enamdict_doc.html. The table in `src/data/jmnedict.ts` keeps, for every entry the file marks as a family name, a male, female or unmarked given name, its written forms and its readings; it is derived from the file and shared under the same licence, and copyright in the file remains the Group's.

What the Group's conditions ask, and where this package does it:

- **Acknowledge the source** in the documentation and the site of whatever uses the file: this file, the README's Licence section and the head of the data file do. A page that shows names from `/jmnedict` must say so on that screen; the entry exports `JMNEDICT_CREDIT`, the line to show.
- **Provide copies of the documentation and licence files** (the licence, section 3, for software packages): shipped in the package, unchanged, in [LICENSES/EDRDG/](LICENSES/EDRDG): `licence.html` (https://www.edrdg.org/edrdg/licence.html), `enamdict_doc.html` (the ENAMDICT/JMnedict documentation, https://www.edrdg.org/enamdict/enamdict_doc.html) and `JMnedict-DTD.xml` (the DTD at the head of the file, which the documentation names as the format's description), with [LICENSES/CC-BY-SA-4.0.txt](LICENSES/CC-BY-SA-4.0.txt). `pnpm data` refreshes them from each download, and the package check fails if one is missing from the packed file.
- **Share alike**: the `/jmnedict` data is CC BY-SA 4.0. Code that merely imports it is not changed by that and stays under its own licence. The main entry and `/full` contain nothing from JMnedict.
- **Keep it current.** The Group asks for a procedure for updating its files regularly. `pnpm refresh` is that procedure, run by hand and never on a timer: it fetches the newest Wikidata, Unihan and JMnedict files into `~/Projects/backups/nanori/<day>-sources` (outside the repository), rebuilds every table with `scripts/build-data.mjs`, runs the quality and coverage checks, and shows the diff of `src/data`, `data/` and `docs/coverage.md`; then `pnpm check` and a commit. `pnpm sources` and `pnpm data` are its first and second halves.

The date and SHA-256 of every file used are in `data/stats.json` (`sources`).

## The demo page and Kamon Crests

Only the demo page (not the package) shows family crests. Kamon Crests (https://github.com/johnmorrisdotca/kamon-crests, MIT) is a development dependency: the site build reads which family names have crests into a small table, and the page loads a crest's drawing from jsDelivr when a card shows it. Kamon Crests draws its crests from the 1892 crest book (National Diet Library 780550, public domain). Nothing from it is in the published package.
