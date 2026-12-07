---
title: "Names in forms"
section: how-to
order: 3
description: "Split a full name, check a furigana and the characters of a given name, convert kana and romaji, handle half-width katakana and old kanji forms, and sort by reading."
---

Everything here works on names people type, with no generator involved. The functions are in the main import; the converters are also entry points of their own, `@johnmorrisdotca/nanori/kana` and `@johnmorrisdotca/nanori/romaji`, a few kilobytes each.

## Split a full name

Many forms have one box for the whole name, and Japanese names have no space between the family name and the given name. `splitName` splits it using the names real people carry, and says how sure it is.

```ts
import { splitName } from "@johnmorrisdotca/nanori";

console.log(splitName("山田太郎"));
console.log(splitName("山田 太郎"));
console.log(splitName("山"));
```

`confidence` runs from 0 to 1. With a space in the text the split is known and the confidence is 1. With the whole reading as the second argument the split is chosen so that the readings fit, and `reading` says how: `"known"`, `"plausible"`, or `"mismatch"` when no split of the reading fits the names (山田太郎 read やまだじろう), and then no reading part is given and the confidence is at most 0.5. The answer is null when the text is too short to split or is not a Japanese name (letters, digits), or when the reading is not kana. Show the split to the person and let them correct it: 名字 and 下の名前 are not always where a program would put the line.

## Check a furigana

`checkReading` answers whether a furigana fits a written name, and gives the reading of each kanji when it can.

```ts
import { checkReading } from "@johnmorrisdotca/nanori";

console.log(checkReading("翔太", "しょうた"));
console.log(checkReading("翔太", "ショウタ").verdict);
console.log(checkReading("山田", "やまた").verdict);
console.log(checkReading("翔太", "ひろし").verdict);
```

The verdict is `"known"` when real people write the name with that reading, `"plausible"` when each kanji can take its share of the reading from the readings it has, `"unlikely"` otherwise, and `"invalid"` when the furigana is not kana or the name is not written in kanji and kana. Katakana and hiragana, full and half width, count the same. Since 26 May 2025 the family register records a reading, which must be one generally accepted for the name's characters, and an unusual one can still be registered with proof that it is in use; so treat `"unlikely"` as a warning that asks the person to look again, never as a rejection.

## Check the characters of a given name

A given name may use only the jōyō kanji, the jinmeiyō kanji, kana, ー and the repeat marks (the law on family registers, 戸籍法施行規則 article 60). `checkGivenName` lists each character that is not allowed. Family names are not limited this way, so it is for given names only.

```ts
import { checkGivenName, kanjiInfo, kanjiList } from "@johnmorrisdotca/nanori";

console.log(checkGivenName("翔太"));
console.log(checkGivenName("髙子"));
console.log(kanjiList("髙"), kanjiInfo("髙")?.strokes);
```

`kanjiList` says which list a kanji is on, and `kanjiInfo` gives its meaning, its strokes and the readings real names give it.

## Old kanji forms

Many names are written with an old or variant form: 髙橋 and 高橋 are the same name, and so are 齋藤 and 斎藤. A database that matches names needs to treat them as one. `toStandardForms` turns the old forms into the standard ones and `sameName` compares two spellings that way, spaces ignored.

```ts
import { sameName, toStandardForms } from "@johnmorrisdotca/nanori";

console.log(toStandardForms("髙橋 﨑山 渡邊"));
console.log(sameName("髙橋", "高橋"), sameName("髙橋", "高田"));
```

Only the pairs that Unihan links are changed, 35 of them; a kanji that has no standard form is left as it is. Store what the person typed, and match on the standard form.

## Kana and romaji

```ts
import { fromRomaji, toHalfWidthKatakana, toHiragana, toKatakana, toRomaji } from "@johnmorrisdotca/nanori";

console.log(toKatakana("やまだ たろう"));
console.log(toHiragana("ヤマダ"));
console.log(toHalfWidthKatakana("ガクセイ"));
console.log(toRomaji("さとう"), toRomaji("さとう", "ascii"), toRomaji("ほんま", "passport"));
console.log(fromRomaji("Jun'ichi"), fromRomaji("Satō"));
```

`toRomaji` writes modified Hepburn with long-vowel marks (`Satō`, and `Sarī` for サリー), plain ASCII (`Sato`) or as a Japanese passport does (`SATO`, `SARI`, and `HOMMA` for ほんま). Long vowels are joined only inside one kanji's reading, so give the reading split by kanji when you have it: `toRomaji("まつうら", "passport")` is `MATSURA`, `toRomaji(["まつ", "うら"], "passport")` (松浦) is `MATSUURA`. `fromRomaji` reads Hepburn with or without marks and the forms people type (`si`, `tu`), and gives null when the text is not romaji. `ō` becomes おう; type `oo` for おお.

Use `"modified-hepburn"` for macrons, `"hepburn-passport"` for uppercase passport spelling, `"kunrei"` for Kunrei-shiki, and `"nihon-shiki"` for Nihon-shiki. The last two use circumflexes. For example, はっちょう gives `hatchō`, `HATCHO`, or `hattyô`, and ぢ is `zi` in Kunrei-shiki and `di` in Nihon-shiki. The older names `"hepburn"` and `"passport"` still work. Check a person's actual passport for their registered spelling. [Ministry of Foreign Affairs passport table](https://www.ezairyu.mofa.go.jp/passport/hebon.html) · [Agency for Cultural Affairs, historical 1954 tables](https://www.bunka.go.jp/kokugo_nihongo/sisaku/joho/joho/kijun/naikaku/roma/honbun.html)

When the reading is known for each kanji, pass the pieces: long vowels are only joined inside a piece, so 小浦 (こ, うら) is `Koura`, not `Kōra`.

```ts
import { toRomaji } from "@johnmorrisdotca/nanori/romaji";

console.log(toRomaji(["こ", "うら"]), toRomaji("こうら"));
```

`romajiKey` turns any spelling of a name into one key (`Satō`, `Satou`, `Satoh` and `SATO` all give `sato`), for matching what people type against what you stored.

## Half-width katakana and width

Some bank and older systems ask for half-width katakana (ﾔﾏﾀﾞ), and some people type it, or type full-width letters and digits. `toHalfWidthKatakana` writes it, and `normalizeWidth` undoes it, together with full-width letters, digits and spaces. Kanji are never changed.

```ts
import { normalizeWidth, splitName, toHalfWidthKatakana, toKatakana } from "@johnmorrisdotca/nanori";

console.log(toHalfWidthKatakana("やまだ"));
console.log(toKatakana(normalizeWidth("ﾔﾏﾀﾞ　ＴＡＲＯ")));
console.log(splitName(normalizeWidth("山田　太郎")));
```

Use `normalizeKana` for a canonical reading. It uses full-width hiragana, joins separate voicing marks and expands repeat marks. Romanization, sorting and reading lookups use the same normalization. Keep the original input for display.

## Sort by reading

Kanji do not sort by how they sound. `sortByReading` puts a list in gojūon order (あいうえお order) by a reading you give for each item, and `compareReadings` is the same for `Array.prototype.sort`.

```ts
import { compareReadings, readingsOf, sortByReading } from "@johnmorrisdotca/nanori";

const names = ["渡辺", "阿部", "佐藤", "伊藤"];
const reading = (name: string) => readingsOf(name)[0]?.hiragana ?? name;
console.log(sortByReading(names, reading));
console.log(["わたなべ", "あべ", "さとう"].sort(compareReadings));
```

Voiced and half-voiced sounds come after the plain ones (か before が), small kana sort as large, and ー sorts as the vowel before it.

## Names that break forms

`edgeCases` gives real names that systems often get wrong: an old kanji form, a one-kanji family name, a four-kanji family name, the repeat mark 々, a given name in kana only, a long reading on one kanji, an apostrophe in romaji (`Jun'ichi`) and more. Put them in a form's tests.

```ts
import { edgeCases } from "@johnmorrisdotca/nanori";

for (const { case: why, name } of edgeCases().slice(0, 6)) console.log(name.kanji, name.romaji, "-", why);
```
