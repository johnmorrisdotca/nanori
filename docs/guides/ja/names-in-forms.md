---
title: "フォームの名前"
section: how-to
order: 3
description: "フルネームの分割、ふりがなと下の名前の文字の確認、かなとローマ字の変換、半角カタカナと旧字体、読み順の並べ替え。"
---

ここで説明するのは、人が入力した名前を扱う関数です。名前の生成とは関係ありません。関数はメインのエントリにあり、変換の関数は `@johnmorrisdotca/nanori/kana` と `@johnmorrisdotca/nanori/romaji` という独立したエントリポイントにもあります。どちらも数キロバイトです。

## フルネームを分ける

フォームには名前の欄が一つだけのことがよくあります。日本人の名前は、名字と下の名前の間にスペースを入れずに書くのがふつうです。`splitName` は、実在の人が持つ名前をもとに分け、どのくらい確かかも返します。

```ts
import { splitName } from "@johnmorrisdotca/nanori";

console.log(splitName("山田太郎"));
console.log(splitName("山田 太郎"));
console.log(splitName("山"));
```

`confidence`（確からしさ）は0から1です。スペースがあれば分け方は決まるので、1になります。全体の読みを第二引数に渡すと、読みが合うように分け方が選ばれ、両方の読みも返ります。短すぎて分けられないときの答えは null です。分けた結果は本人に見せて、直せるようにしてください。名字と下の名前の境目は、プログラムが判断した位置と違うことがあります。

フォームの欄を自動で埋めるか、本人に確認するかを決めるには、`splitNameCandidates` を使います。`candidates` には、根拠の強い順に区切りの候補が入ります。各候補には、名字と下の名前をその表記で使う人の数、スペースで区切られていたか、入力されたふりがなが合うかが含まれます。入力が無効、短すぎる、読みが合わない、根拠が足りない、または複数の候補が僅差の場合は `best` が null になり、`abstention` に理由が入ります。たとえば「平松雄」には区切りの候補が二つあり、「たいらまつお」という読みは「平」と「松雄」の組み合わせを裏づけます。

```ts
import { splitNameCandidates } from "@johnmorrisdotca/nanori";

const result = splitNameCandidates("平松雄");
console.log(result.abstention, result.candidates.map(({ family, given, evidence }) => [family, given, evidence]));
console.log(splitNameCandidates("平松雄", "たいらまつお").best?.family);
```

スペースがない場合、名字と下の名前がどちらもデータにあるときだけ候補を推奨します。候補は、まず入力された読みの一致度、次に表記の根拠で並べます。上位二つの候補がこの二つの点で同じで、出現頻度のスコアの差が15%以内なら、本人に確認するようにします。`splitName` は従来どおり、候補を絞り切れなくても推定結果を返します。

seimeiとの比較は、次の二つのコマンドで実行できます。Nanoriの `/full` で生成した一般的な名前120組と珍しい名前120組からスペースを除き、メインのエントリで分割して正解、誤り、判定保留の件数を数えます。メインのデータにない名前も含まれます。この比較では、メインのエントリにふりがなを渡す場合と、ふりがなを渡さずに `/full` を使う場合も試します。比較用パッケージは、Gitの管理対象外のフォルダーにインストールします。比較スクリプトはリポジトリにあります。

```sh
npm install --prefix .cache/seimei --no-save --no-package-lock --ignore-scripts --no-audit --no-fund seimei@1.1.1
node scripts/benchmark-splits.ts
```

## ふりがなを確かめる

`checkReading` は、ふりがなが書かれた名前に合うかを答え、分かるときは漢字ごとの読みも返します。

```ts
import { checkReading } from "@johnmorrisdotca/nanori";

console.log(checkReading("翔太", "しょうた"));
console.log(checkReading("翔太", "ショウタ").verdict);
console.log(checkReading("山田", "やまた").verdict);
console.log(checkReading("翔太", "ひろし").verdict);
```

判定の `"known"` は、実在の人がその読みで名乗っている名前です。`"plausible"` は、漢字ごとの読みを組み合わせればありうる読みです。それ以外は `"unlikely"` です。ふりがなにかな以外の文字が入っているときや、名前が漢字とかなで書かれていないときは `"invalid"` です。カタカナとひらがな、全角と半角は同じに扱います。2025年5月26日から、戸籍に氏名の読み方（ふりがな）が載るようになりました。その読み方は、氏名の文字の読み方として一般に認められているものでなければなりません。ただし、一般的でない読み方も、使われていることを示す書類があれば届け出られます。そのため、`"unlikely"` は本人にもう一度見てもらうための警告として使い、入力を断る理由にはしないでください。

## 下の名前の文字を確かめる

下の名前に使えるのは、常用漢字、人名用漢字、かな、ー、くり返し記号だけです（戸籍法施行規則第60条）。`checkGivenName` は、使えない文字を一つずつ挙げます。名字にはこの制限がないので、下の名前だけに使ってください。

```ts
import { checkGivenName, kanjiInfo, kanjiList } from "@johnmorrisdotca/nanori";

console.log(checkGivenName("翔太"));
console.log(checkGivenName("髙子"));
console.log(kanjiList("髙"), kanjiInfo("髙")?.strokes);
```

`kanjiList` は漢字がどの表にあるかを答えます。`kanjiInfo` は意味、画数、実際の名前で使われる読みを返します。

## 旧字体

名前には旧字体や異体字が使われます。髙橋と高橋は同じ名字で、齋藤と斎藤もそうです。名前を突き合わせるデータベースでは、同じものとして扱う必要があります。`toStandardForms` は旧字体を標準の字に直し、`sameName` はその形で二つの表記を比べます。スペースは無視します。

```ts
import { sameName, toStandardForms } from "@johnmorrisdotca/nanori";

console.log(toStandardForms("髙橋 﨑山 渡邊"));
console.log(sameName("髙橋", "高橋"), sameName("髙橋", "高田"));
```

直すのは、Unihanが結びつけている組み合わせ（38組）だけです。標準の字がない漢字はそのままです。入力された文字をそのまま保存して、照合するときに標準の形で比べてください。

## かなとローマ字

```ts
import { fromRomaji, toHalfWidthKatakana, toHiragana, toKatakana, toRomaji } from "@johnmorrisdotca/nanori";

console.log(toKatakana("やまだ たろう"));
console.log(toHiragana("ヤマダ"));
console.log(toHalfWidthKatakana("ガクセイ"));
console.log(toRomaji("さとう"), toRomaji("さとう", "ascii"), toRomaji("ほんま", "passport"));
console.log(fromRomaji("Jun'ichi"), fromRomaji("Satō"));
```

`toRomaji` は、長音記号つきの修正ヘボン式（`Satō`、サリーなら `Sarī`）、記号なしのASCII（`Sato`）、パスポート式（`SATO`、`SARI`、ほんまなら `HOMMA`）で書きます。長音を一つにまとめるのは、一つの漢字の読みの中だけです。漢字ごとに分けた読みがあれば、それを渡してください。`toRomaji("まつうら", "passport")` は `MATSURA`、`toRomaji(["まつ", "うら"], "passport")`（松浦）は `MATSUURA` になります。`fromRomaji` は、記号ありとなしのヘボン式と、人がよく入力する形を読みます。名前の訓令式のつづりに合わせて、`si`、`ti`、`tu`、`hu`、`zi` は「し、ち、つ、ふ、じ」になります。「てぃ」は `thi`、「とぅ」は `twu` と入力します。ローマ字でないときは null を返します。`ō` は「おう」になるので、「おお」は `oo` と入力します。

`"modified-hepburn"` は長音記号つきの修正ヘボン式、`"hepburn-passport"` は大文字のパスポート式、`"kunrei"` は訓令式、`"nihon-shiki"` は日本式です。訓令式と日本式では、長音を曲折アクセント付きの母音（`ô`）で表します。たとえば「はっちょう」は順に `hatchō`、`HATCHO`、`hattyô`、`hattyô` となり、「ぢ」は訓令式では `zi`、日本式では `di` です。従来の `"hepburn"` と `"passport"` の指定も使えます。本人の登録表記は、実際の旅券で確認してください。参考：[外務省のヘボン式ローマ字綴方表（旅券）](https://www.ezairyu.mofa.go.jp/passport/hebon.html)・[内閣告示「ローマ字のつづり方」（1954年、文化庁掲載）](https://www.bunka.go.jp/kokugo_nihongo/sisaku/joho/joho/kijun/naikaku/roma/honbun.html)

漢字ごとの読みが分かっているときは、読みを分けて渡します。人名のローマ字表記では、長音は同じ区切りの中の母音だけまとめます。小浦（こ、うら）は `Koura` です。

```ts
import { toRomaji } from "@johnmorrisdotca/nanori/romaji";

console.log(toRomaji(["こ", "うら"]), toRomaji("こうら"));
```

キーボード入力のローマ字で読みを検索するときは、`RomajiStyle` に `"keyboard"` を指定します。読みに書かれた母音をそのまま残すので、「とうきょう」は `toukyou`、「じゅうどう」は `juudou` になります。小さい「っ」は、原則として次の子音を重ねて表します（「がっこう」は `gakkou`、「まっちゃ」は `matcha`）。「ん」は `n` と書き、次の音が n で始まるときは `nn` にします（「はんのう」は `hannou`）。「あいうえお」と「やゆよ」（小さい字を除く）の前では `n'` にします（「じゅんいち」は `jun'ichi`）。カタカナの音のあとの「ー」は、その音の母音を重ねます（「ゲーム」は `geemu`）。ひらがなの「ー」はハイフンにします（「げーむ」は `ge-mu`）。

```ts
import { toRomaji, type RomajiStyle } from "@johnmorrisdotca/nanori/romaji";

const style: RomajiStyle = "keyboard";
console.log(toRomaji("とうきょう", style), toRomaji("じゅうどう", style));
```

`"keyboard"` では、読みを分けた配列で渡しても、つなげてから変換します。全角の仮名と、一般的な日本語の句読点や記号は変換し、漢字、ラテン文字、半角カタカナはそのまま残します。

`romajiKey` は、どの書き方の名前も一つのキーにします（`Satō`、`Satou`、`Satoh`、`SATO` はどれも `sato`）。入力された文字と保存した文字を照らし合わせるときに使います。

## 半角カタカナと文字幅

銀行や古いシステムには半角カタカナ（ﾔﾏﾀﾞ）を求めるものがあり、人が半角カタカナや全角の英数字を入力することもあります。`toHalfWidthKatakana` は半角カタカナに書き、`normalizeWidth` は半角カタカナ、全角の英数字、スペースを標準の幅に戻します。漢字は変えません。

```ts
import { normalizeWidth, splitName, toHalfWidthKatakana, toKatakana } from "@johnmorrisdotca/nanori";

console.log(toHalfWidthKatakana("やまだ"));
console.log(toKatakana(normalizeWidth("ﾔﾏﾀﾞ　ＴＡＲＯ")));
console.log(splitName(normalizeWidth("山田　太郎")));
```

照合用の読みには `normalizeKana` を使えます。全角ひらがなにそろえ、分かれて入力された濁点・半濁点を前の文字に結合し、くり返し記号を展開します。人名のローマ字表記、読み順の並べ替え、読みの検索にも同じ処理が使われます。入力された表記は別に残してください。

## 読み順に並べる

漢字のままでは、読みの順に並びません。`sortByReading` は、項目ごとに渡す読みを使って、五十音順に並べます。`compareReadings` は、`Array.prototype.sort` にそのまま渡せる同じ比較関数です。

```ts
import { compareReadings, readingsOf, sortByReading } from "@johnmorrisdotca/nanori";

const names = ["渡辺", "阿部", "佐藤", "伊藤"];
const reading = (name: string) => readingsOf(name)[0]?.hiragana ?? name;
console.log(sortByReading(names, reading));
console.log(["わたなべ", "あべ", "さとう"].sort(compareReadings));
```

濁音と半濁音は清音の後に来ます（かの次にが）。小さいかなは大きいかなと同じに並べ、ーは直前の母音として並べます。

## フォームでつまずきやすい名前

`edgeCases` は、システムがよく間違える実在の名前を返します。旧字体、漢字一字の名字、漢字四字の名字、くり返し記号「々」、かなだけの下の名前、漢字一字に長い読みがある名前、ローマ字でアポストロフィが要る名前（`Jun'ichi`）などです。フォームのテストに入れてください。

```ts
import { edgeCases } from "@johnmorrisdotca/nanori";

for (const { case: why, name } of edgeCases().slice(0, 6)) console.log(name.kanji, name.romaji, "-", why);
```

フォームのテストデータは、`/fixtures` エントリの `formFixtures` から取得できます。`rareKanji` は珍しい漢字を含む表記とその標準の表記、`widths` は幅や濁点の書き方が異なる入力と正規化した読み、`ambiguousReadings` は一つの表記に対する複数の読みです。`sortOrder` には並べ替える前の一覧と、期待される五十音順の一覧が入っています。テストデータを保存するときは、返された `datasetVersion` も一緒に保存してください。

```ts
import { formFixtures } from "@johnmorrisdotca/nanori/fixtures";

const { rareKanji, sortOrder } = formFixtures();
console.log(rareKanji[0]?.written, sortOrder.expected);
```
