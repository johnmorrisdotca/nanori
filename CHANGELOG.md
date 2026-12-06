# Changelog

All notable changes to this project are written here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.0] - 2026-12-07

The first version.

### Added

- **People, families and names from real Japanese names**, weighted by how common each is and seeded, so a seed gives the same names on every machine: `person`, `people`, `personStream`, `family`, `surname(s)` and `givenName(s)`. 9,240 family names and 14,625 given names, each carried by at least two real people (Wikidata, CC0).
- **Every script and reading**: kanji, hiragana, katakana, half-width katakana, Hepburn, ASCII and passport romaji, with furigana per kanji; `waysToWrite`, `readingsOf`, `search`, `kanjiInfo` and `kanjiList`.
- **Eras, regions and themes**, from the decade people were born in, where they were born and the kanji's meanings. A given name counts for a decade only where it belongs (two bearers near it and 15% of its use there); births after 2010, which no free source covers, take the 2000s' names, and `widen: false` refuses instead.
- **Honest data**: each kanji's share of the reading checked against 115 names a reader would split (落合 おち.あい), names read as a whole (明日香 Asuka) kept in one piece, recorded pen and stage names left out, and names borne equally by men and women given to neither. Measured in `docs/coverage.md`; a Japanese reviewer passed 192 of 200 fresh people.
- **Name handling**: `splitName`, `checkReading`, `checkGivenName`, `toStandardForms`, `sameName`, `edgeCases`, sorting by reading, width and kana conversion, and CSV, JSON and SQL output.
- **The old package's API** (`generateSurnames`, `generateGivenNames`, `generateFullNames`, `searchNames`, `getAvailableTags`, `getStats`) and a faker-style `fakerPerson()`.
- **Entries** `/full` (every name), `/jmnedict` (JMnedict's name entries, CC BY-SA 4.0, opt in), `/kana` and `/romaji`, and a command line.
- **A demo** in English and Japanese, with a "Put it in your page" tab (the family's embed panel: a script tag, an ES module, React, Vue, Angular, Svelte or an iframe) and an embed page, `embed.html`, for a site that cannot run script.
- **Documentation** in English and Japanese: ten guides (getting started, people and families, names in forms, output, frameworks, HTML and CDN, bundlers, the iframe, TypeScript and Node, data and licences), the API reference, and TSDoc with a running example on every export.
- **Tested usage**: `pnpm test:usage` builds or opens every example in `examples/` (jsDelivr, unpkg, an iframe, Node, TypeScript, Vite, webpack, React, Vue, Svelte and Angular) against the package as npm packs it, and holds the guides to those files word for word.
- **`pnpm refresh`**, run by hand, fetches the sources into `~/Projects/backups/nanori/<day>-sources`, rebuilds the data, runs the quality and coverage checks and shows the diff.
- Workflows for CI, GitHub Pages and a tag-triggered release to npm by trusted publishing.

[Unreleased]: https://github.com/johnmorrisdotca/nanori/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/johnmorrisdotca/nanori/releases/tag/v0.1.0
