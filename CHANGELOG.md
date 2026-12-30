# Changelog

All notable changes to this project are written here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.5.2] - 2026-12-29

- Crest links in the demo now use the new Hyakumon addresses with the crest number and ID. / デモの家紋リンクを、家紋番号とIDが入った百紋の新しいアドレスに変えました。

## [0.5.1] - 2026-12-28

- The demo and the docs site have the family's new header, tabs, buttons and footer, from Kazoku UI 2.1. / デモとドキュメントサイトのヘッダー、タブ、ボタン、フッターを、Kazoku UI 2.1 の新しいものにしました。

## [0.5.0] - 2026-12-25

### Changed

- `DATASET_VERSION` changes. With the same seed, a person can differ where the name is now kept out as a famous person's. / `DATASET_VERSION` が変わります。著名人の名前として新しく除外される場合は、同じシード値でも別の人になります。
- In `people()`, one name drawn again can change every row after it: in a test, 15 of 40 seeds of 1,000 people differed with the main import, and 22 with `/full`. / `people()` では、一つの名前を選び直すと、それより後の行もすべて変わることがあります。1,000人分を40通りのシード値で試すと、メインのエントリでは15通り、`/full` では22通りで結果が変わりました。
- The site has a site map, so search engines can find every page. / サイトマップを追加し、検索エンジンがすべてのページを見つけられるようにしました。
- `嶋`, `冨` and `槇` now count as variant forms of `島`, `富` and `槙`. / `嶋`・`冨`・`槇` を `島`・`富`・`槙` の異体字として扱うようになりました。
- `fromRomaji` reads `ti` and `tu` as ち and つ, as names are spelled; type `thi` and `twu` for てぃ and とぅ. It also reads `tsa`, `tsi`, `tse` and `tso`. / `fromRomaji` は、名前のつづりに合わせて `ti` と `tu` を「ち」と「つ」と読みます。「てぃ」は `thi`、「とぅ」は `twu` と入力します。`tsa`、`tsi`、`tse`、`tso` も読めるようになりました。

### Fixed

- The full names of famous living people that the data can make are now kept out, written another way too (辺 and 邉, 佐々木 and 佐佐木). / データから作れる存命の著名人のフルネームは、別の書き方をした場合（辺と邉、佐々木と佐佐木）も除外するようになりました。
- Names such as 渡邊 and 真樹 are split into the right readings. / 渡邊や真樹などの名前を、読みを漢字ごとに正しく分けるようになりました。
- `splitName` splits a name written with old forms, such as 黑田清輝, as it does the new, and keeps what was written. / `splitName` は、黑田清輝のように旧字体で書いた名前も新字体と同じように分け、結果は書いたとおりの字で返します。
- The dictionary keeps readings written with ゝ and ゞ, such as すゞ. / 辞書に、すゞ のように ゝ や ゞ を使う読みを残すようになりました。
- What a seed gives no longer depends on the calls made before it. / 同じシード値の結果が、それまでの呼び出しに左右されなくなりました。
- Very long names, readings and searches are answered quickly instead of freezing or crashing. / とても長い名前、読み、検索でも、固まったり落ちたりせず、すぐに結果を返します。
- `search` and `findNames` refuse a `limit` that is not a whole number. / `search` と `findNames` は、整数でない `limit` を受け付けなくなりました。
- Names with variation selectors are read. / 異体字セレクタの付いた名前も読めるようになりました。
- `sameName` and `checkGivenName` ignore differences in character width and in how voicing marks are stored. / `sameName` と `checkGivenName` は、全角と半角の違いや、濁点が別の文字になっているかどうかを区別しません。
- `kanjiList` and `kanjiInfo` answer for one character only. / `kanjiList` と `kanjiInfo` は、一文字を渡したときだけ結果を返します。
- Kunrei and Nihon-shiki romaji write ふぁ and つぁ correctly, `fromRomaji` reads a curly apostrophe, and a leading ー no longer writes an ā. / 訓令式と日本式で ふぁ と つぁ を正しく書くようになり、`fromRomaji` は曲がったアポストロフィ（’）も読めます。先頭の「ー」が ā になることもなくなりました。
- An unknown title, script or column is refused instead of being written as `undefined`. / 対応していない敬称、文字の種類、列の名前は、`undefined` と書かずにエラーにします。
- The command line ends quietly when its output is cut short, asks for a missing option value and keeps `=` in a seed. / コマンドは、出力が途中で打ち切られても静かに終わり、オプションの値が抜けていれば知らせ、シード値の中の `=` もそのまま使います。
- The demo handles a strange address, loads a failed crest again and escapes the seed in the copied code. / デモは、不正なURLでも表示し、読み込みに失敗した家紋は読み直し、コピー用コードではシード値をエスケープします。

## [0.4.0] - 2026-12-23

### Added

- A `/tags` entry: find names by kind in English or Japanese, such as Okinawan surnames, Heisei-era names or names with uncommon kanji, and read any name's tags. `/tags` を追加しました。沖縄に多い名字、平成の名前、常用漢字でない漢字を使う名前などの種類を、英語か日本語で指定して名前を探せます。どの名前のタグも調べられます。

### Changed

- Results of the `themes` option change. `themes` オプションで得られる結果は、以前とは変わります。
- Virtue, wisdom, strength, peace, beauty and joy now belong to given names only. Asking `surname` or `surnames` for only those themes now throws a `RangeError`, as any impossible request does, and `generateSurnames` returns an empty list for them (its `beauty` tag still gives flower surnames). 徳、知恵、強さ、平和、美しさ、喜びのテーマは下の名前だけに付くようになりました。`surname` や `surnames` にこれらのテーマだけを指定すると、条件に合う名前がない場合と同じく `RangeError` になります。`generateSurnames` は空の配列を返します（`generateSurnames` の `beauty` タグは花も含むため、花の名字が返ります）。
- A given name ending in 一, 二, 三, 四 or 五 counts as birth order only when that final kanji is read as a number (一 read かず no longer counts). 末尾が一、二、三、四、五の下の名前は、その漢字を数として読む場合だけ出生順のテーマに入ります（一を「かず」と読む名前は入りません）。
- The README is in English and Japanese, and the package keywords are narrowed to forty. README を英語と日本語で書き、パッケージのキーワードを40個にしました。

### Fixed

- Theme tags are now decided from checked lists of kanji instead of words in the kanji's English meanings, and many false themes are gone (子 is no longer a plant, 倉 no longer the sea, 熊 no longer light). テーマの決め方を変えました。漢字の英語の意味に含まれる単語で判定するのをやめ、一字ずつ確認した漢字の一覧を使います。これにより、多くの誤ったテーマがなくなりました（子が植物、倉が海、熊が光のテーマに入ることはもうありません）。
- The demo names its “About the name” link in English and Japanese and uses native groups for its option buttons. デモの「名前について」リンクに日英のラベルを付け、選択肢のボタンを標準のフォームグループにまとめました。

## [0.3.0] - 2026-12-11

### Added

- `toRomaji(kana, "keyboard")` keeps written vowels for typed reading searches, such as `toukyou` and `juudou`.

## [0.2.0] - 2026-12-09

### Added

- Opt-in `/fixtures` entry with test cases for rare kanji, width variants, ambiguous readings and gojūon ordering.
- Ranked name splits with written-name counts and furigana evidence, including explicit abstention for form callers.
- A dataset fingerprint that can be pinned alongside the fixture date, and caller-supplied random functions for person streams and faker-style calls.
- Named romanization profiles for passport Hepburn, modified Hepburn, Kunrei-shiki and Nihon-shiki, and canonical kana normalization for conversion, sorting and reading lookups.

- Demo page: Download TXT with a kanji, romaji or both line format that Copy all shares, kept names (saved in the browser) with the same exports, a speaker button that reads the kana aloud when the browser has a Japanese voice, and the family crest from Kamon Crests on family names that have one.

### Fixed

- Legacy generation filters by actual kanji count and reports the given-name gender category in full-name results. The documented legacy API shapes and counts are tested against the 1.0.0 contract.

### Changed

- The demo uses shared furigana for the title, generated names, lookup and form results, and embed previews. デモのタイトル、生成した名前、検索・フォームの結果、埋め込みプレビューに共通のふりがな表示を使います。
- The famous-name guard now uses at least 12 Wikimedia sitelinks, up from 10, to keep the main bundle inside its existing byte budget.

## [0.1.0] - 2026-12-07

The first version.

### Added

- **People, families and names from real Japanese names**, weighted by how common each is and seeded, so a seed gives the same names on every machine: `person`, `people`, `personStream`, `family`, `surname(s)` and `givenName(s)`. 9,234 family names and 14,553 given names, each carried by at least two real people (Wikidata, CC0).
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
- **Exact dates.** Eras run from the day they began to the day they ended (`ERAS` gives both; Reiwa runs through `today`), and every birth date falls inside the era, decade or years asked for and no later than `today`. Years that are not whole, ranges that start after `today` and days that do not exist (2026-02-30) are `RangeError`s. A `Date` for `today` is read as the day it is in Japan, so a seed gives the same ages on every machine; the command line takes `--today`.
- **Safe for screenshots.** A full name written the same as a famous living person's (Wikidata: people with Wikipedia articles in ten or more languages, such as 木村 拓哉 Kimura Takuya) is drawn again, whatever its reading; `avoidFamous: false` turns that off and `exclude` takes your own names. The package keeps only hashes of those names.
- **`unique: "written"`** for people never written the same twice, whatever the reading; `femaleShare` is kept exactly.
- **JMnedict's documentation travels with its data**: the Group's licence, the JMnedict documentation and the file's DTD are in `LICENSES/EDRDG/`, as the licence asks of a software package; an entry marked both male and female (かおる Kaoru) keeps both.

### Fixed

Before the first release, after an independent review:

- `splitName` never states a reading that does not fit (山田太郎 read やまだじろう says `reading: "mismatch"` and gives no reading part), and gives null for text that is not a Japanese name; `checkReading` answers `"invalid"` for furigana that is not kana.
- `ruby` escapes its `separator` like everything else.
- Romaji: the long-sound mark lengthens any vowel (サリー is Sarī, passport SARI); の before お is not a long vowel (せのお is Senoo, SENOO); `ゝ` and `ゞ` repeat the kana before them (すゞき is Suzuki); and the docs say that a reading given as one string cannot show where two kanji meet (まつうら).
- Kana: `toHiragana` and `toKatakana` convert the repeat marks ヽヾ and ゝゞ; a kana followed by a separate voicing mark compares and converts as one character; lookups accept half-width katakana (`waysToWrite("ｻﾄｳ")`).
- Options are checked before anything is cached, so a wrong value fails every time; a stream's seed cannot be changed per call.
- `formatName` with `script: "passport"` puts the family name first, as `name.passport` does; `family()` with `gender: "unisex"` gives the children unisex names.
- Data: the names that schools of traditional music and dance give their members (清元 Kiyomoto) are not family names; the given names of painters, calligraphers and potters born before 1912, mostly art names (五雲 Goun), are not counted; and one bearer recorded against what a thin name's last kanji almost always marks (夏花 Kahana) is taken as a slip in the source.

[Unreleased]: https://github.com/johnmorrisdotca/nanori/compare/v0.5.2...HEAD
[0.5.2]: https://github.com/johnmorrisdotca/nanori/compare/v0.5.1...v0.5.2
[0.5.1]: https://github.com/johnmorrisdotca/nanori/compare/v0.5.0...v0.5.1
[0.2.0]: https://github.com/johnmorrisdotca/nanori/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/johnmorrisdotca/nanori/releases/tag/v0.1.0
