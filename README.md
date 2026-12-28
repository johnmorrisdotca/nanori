# Nanori 名乗り

**Nanori** is a Japanese name generator for test data, seed data and fiction: it makes realistic Japanese people from real family and given names, picked as often as real people carry them, with kanji, hiragana, katakana furigana, Hepburn romaji, gender, era and birth date, and it gives apps the helpers they need for real Japanese names (split a full name, convert kana and romaji, sort by reading, check furigana and name kanji). The name has two meanings: 名乗り (nanori) is "giving one's name", and nanori are also the kanji readings used only in names.

**Nanori** は、テストデータ、シードデータ、創作に使える日本人名ジェネレーターです。実在する名字と下の名前を、その名前の人が多いほど出やすいように選び、実在しそうな日本人のデータを作ります。漢字、ひらがな、カタカナのふりがな、ヘボン式ローマ字、性別、生まれた時代、生年月日が付きます。アプリで実在の日本人の名前を扱うために、フルネームを分ける、かなとローマ字を変換する、読み順に並べ替える、ふりがなや名前に使う漢字を確かめるといった機能もあります。名乗り（nanori）には、自分の名前を告げることと、人の名前だけに使われる漢字の読みという二つの意味があります。

Try it in the browser: [johnmorrisdotca.github.io/nanori](https://johnmorrisdotca.github.io/nanori/).

ブラウザで試せます。[johnmorrisdotca.github.io/nanori](https://johnmorrisdotca.github.io/nanori/)

<table align="center">
<tr>
<td align="center" valign="top">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/johnmorrisdotca/nanori/main/docs/images/desk-dark.png">
<img src="https://raw.githubusercontent.com/johnmorrisdotca/nanori/main/docs/images/desk-light.png" alt="The demo on a desk: the header, five tabs, rows of buttons for kind, gender, era, how common and how many, a seed box, and cards of Japanese people with furigana, romaji, katakana, birth year and the meaning of each kanji." width="560">
</picture><br>
<em>On a desk: the Generate tab, with twelve people from the seed "sakura".</em>
<br><em>パソコンの「名前を作る」タブです。シード値「sakura」で12人分を表示しています。</em>
</td>
<td align="center" valign="top">
<picture>
<source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/johnmorrisdotca/nanori/main/docs/images/phone-dark.png">
<img src="https://raw.githubusercontent.com/johnmorrisdotca/nanori/main/docs/images/phone-light.png" alt="The demo on a phone: the header, the tabs, the seed box and cards of Japanese people with furigana, romaji, katakana and meanings." width="240">
</picture><br>
<em>On a phone: the same names, two to a row.</em>
<br><em>スマートフォンでは、同じ名前が1行に2件ずつ並びます。</em>
</td>
</tr>
</table>

## In 30 seconds / 30秒で試す

```sh
npx @johnmorrisdotca/nanori --count 5 --seed demo --today 2026-12-07
```

```ts
import { person, people, toCSV } from "@johnmorrisdotca/nanori";

const p = person({ seed: "demo", today: "2026-12-07" });
p.name.kanji;    // "永野 貴子"
p.name.katakana; // "ナガノ タカコ"
p.name.romaji;   // "Nagano Takako"
p.birthYear;     // 1974, a year people named 貴子 were born in

const rows = people({ count: 500, seed: "fixtures", today: "2026-12-07" }); // the same 500 people on every machine
toCSV(rows);
```

For repeatable fixtures, pin the package version, import the same entry point, and save the generator options with a fixed `seed`, `today` and `datasetVersion`. Save the value of `DATASET_VERSION` as a literal so a data change raises an error during replay. See the [fixture recipe](docs/guides/typescript-and-node.md#test-data-for-a-test-runner).

毎回同じテストデータを作るには、パッケージのバージョンを固定し、同じエントリポイントをインポートして、固定した `seed`、`today`、`datasetVersion` を含む生成オプションを保存します。データが変わると再現時にエラーが出るように、`DATASET_VERSION` の値はリテラルとして保存してください。[テストデータの用意のしかた](docs/guides/ja/typescript-and-node.md#テスト用のデータ)をご覧ください。

## Who it is for / こんな方に

- Developers and designers who need realistic Japanese people for test data, seed data, demos and screenshots, in place of faker's small ja locale.
  <br>faker の収録数が少ない日本語ロケールの代わりに、テストデータ、シードデータ、デモ、スクリーンショット用に実在しそうな日本人のデータが欲しい開発者やデザイナー向けです。
- Developers handling real Japanese names in forms: splitting a full name, converting kana and romaji, checking a furigana field, sorting by reading, and testing with the names that break systems.
  <br>入力フォームで実在の日本人の名前を扱う開発者向けです。フルネームの分割、かなとローマ字の変換、ふりがな欄の確認、読み順での並べ替え、システムで問題を起こす名前を使ったテストができます。
- Writers and game makers naming characters by era, gender and theme.
  <br>時代や性別、テーマに合わせて登場人物の名前を付ける作家やゲーム制作者向けです。

## Features / 特徴

### What's in it / できること

- **Real names, weighted by how common they are.** 9,234 family names and 14,553 given names, each carried by at least two real people (Wikidata, CC0). 佐藤 comes up as often as it does in a class list; nothing is made by joining kanji.
  <br>**実在の名前を、よくある名前ほど出やすく選びます。** 名字9,234件と下の名前14,553件は、どれも実在する2人以上が持つ名前です（Wikidata、CC0）。佐藤が出る割合はクラス名簿で見かけるのと同じくらいです。漢字をつなぎ合わせて作った名前はありません。
- **`rarity`**: `common` (true to life, the default), `mixed`, or `rare`.
  <br>**`rarity`** で、`common`（実際の割合に近い「よくある」、既定値）、`mixed`（「ミックス」）、`rare`（「珍しい」）を選べます。
- **Seeded**: a seed string gives the same names on every machine and in every browser.
  <br>**シード値**に文字列を指定すると、どのマシンでもどのブラウザでも同じ名前が出ます。
- **Every way to write a name**: kanji, hiragana, katakana, half-width katakana, Hepburn with long-vowel marks (Satō), plain ASCII (Sato) and passport style (SATO, HOMMA), and each kanji with the reading it takes and its meaning.
  <br>**名前のあらゆる表記**がそろっています。漢字、ひらがな、カタカナ、半角カタカナ、長音記号付きのヘボン式（Satō）、記号なしのASCII（Sato）、パスポート式（SATO、HOMMA）に加え、名前の中での漢字一字ごとの読みと意味も分かります。
- **Eras that the data supports**: given names by the decade their bearers were born in, from the 1870s; `era: "showa"` or `decade: 1950` gives names that people born then carry (恵子, 美智子, 雅之), a birth date in those years and an age.
  <br>**データがある時代**に合わせて名前を選べます。下の名前は、その名前を持つ人の生まれた年代ごとに、1870年代から分かれています。`era: "showa"` や `decade: 1950` を指定すると、その時期に生まれた人が持つ下の名前（恵子、美智子、雅之）と、その期間内の生年月日、年齢が得られます。
- **Many readings, many spellings**: `waysToWrite("Hiroshi")` (20 spellings from the main import, 76 from `/full`) and `readingsOf("林")`, from real people's names; newer names such as Haruto are in `/full` (7) and `/jmnedict` (27), which adds JMnedict's name entries.
  <br>**さまざまな読み方と書き方**を実在の名前から調べられます。`waysToWrite("Hiroshi")` はメインのエントリで20通り、`/full` で76通りの書き方が見つかり、`readingsOf("林")` は読み方を返します。Haruto のような比較的新しい名前は `/full`（7通り）と、JMnedict の人名項目を加えた `/jmnedict`（27通り）に入っています。
- **Order, honorifics and furigana**: Japanese or Western order, さん, 様, 君, ちゃん, 先生, and ruby HTML with each kanji over its own reading (and a whole-word reading over the whole name).
  <br>**名前の順序、敬称、ふりがな**を指定できます。名字を先にする日本式と下の名前を先にする西洋式を選べます。敬称には「さん」「様」「君」「ちゃん」「先生」が使えます。HTMLのルビでは、漢字一字ずつに読みを付け、名前全体で一つの読みになる場合は名前全体に付けます。
- **Regions**: family names typical of Okinawa, Tōhoku and seven other regions, from where people were born.
  <br>**地域**を指定すると、沖縄や東北など9地域に多い名字を選べます。地域は人の出生地をもとにしています。
- **Themes**: 20 themes (sea, sky, seasons, flowers, colours, virtue, numbers, birth order and more). All but birth order are decided by a hand-checked list of the kanji that mean it in a name, with a few whole words such as 百合 (lily) decided as words; birth order comes from the form and reading of the name. Joy includes love and good fortune. Virtue, wisdom, strength, peace, beauty and joy belong to given names only: a family name never has them, and in a full name they ask only about the given name. Asking `surname` or `surnames` for only those six throws a `RangeError`, and `generateSurnames` returns an empty list (its `beauty` tag still gives flower surnames).
  <br>**テーマ**は、海、空、季節、花、色、徳、数字、きょうだいの出生順などの20種類です。出生順以外のテーマは、名前の中でその意味を持つ漢字を一字ずつ確認した一覧で決めています。百合のように、漢字一字ずつの意味とは違う一部の言葉は、言葉ごとに決めています。出生順は名前の形と読みから判定します。喜びのテーマには、愛情や縁起のよさを表す漢字も含まれます。徳、知恵、強さ、平和、美しさ、喜びのテーマは下の名前だけのテーマで、名字には付きません。フルネームを作るときにこれらを指定すると、下の名前だけが条件になります。`surname` や `surnames` にこの6つだけを指定すると `RangeError` になり、`generateSurnames` は空の配列を返します（`generateSurnames` の `beauty` タグは花も含むため、花の名字が返ります）。
- **Kinds of name**: `findNames("Okinawan surnames")` or `findNames("平成の名前")` from `/tags` finds names by family or given, common or rare, how they are written, region, era and theme; `tagsOfName` gives one name's tags.
  <br>**名前の種類**で探せます。`/tags` の `findNames("沖縄の名字")` や `findNames("平成の名前")` は、名字か下の名前か、よくあるか珍しいか、書き方、地域、時代、テーマから名前を探します。`tagsOfName` は、一つの名前のタグを返します。
- **Validation**: is a kanji allowed in a given name today (jōyō and jinmeiyō, all 2,136 + 864, and the everyday forms 剥, 叱, 填 and 頬), stroke counts, does a furigana fit a name, old kanji forms (髙 and 高).
  <br>**名前の確認**では、下の名前に現在使える漢字か（常用漢字2,136字と人名用漢字864字のすべてに加え、ふだん使う字体の剥・叱・填・頬も対象）、画数、名前にふりがなが合うか、旧字体と対応する字体（髙と高）を確かめられます。
- **Test data at scale**: `people({ count: 10000 })` in under 0.1 s, unique full names (by written name and reading, or by written name alone with `unique: "written"`), exact gender balance, CSV, JSON and SQL.
  <br>**大量のテストデータ**を作れます。`people({ count: 10000 })` は0.1秒未満で実行できます。フルネームの重複は表記と読みの組み合わせで判定し、`unique: "written"` では表記だけで判定します。指定どおりの男女比で生成でき、CSV、JSON、SQLで出力できます。
- **Safe for screenshots**: a full name written like a famous living person's (木村 拓哉 Kimura Takuya) is drawn again, and `exclude` takes your own list.
  <br>**スクリーンショットに載せても安心です。** フルネームの表記が存命の著名人（木村 拓哉 Kimura Takuya など）と同じになった場合は、選び直します。`exclude` には、自分で指定した除外リストを渡せます。
- **Families**: `family()` gives two parents and children sharing one family name, with birth years that fit.
  <br>**家族**は `family()` で作れます。親2人と子どもが同じ名字を持ち、親子の年齢に合う出生年が付きます。
- **A command line** that prints a table or writes CSV, JSON or SQL.
  <br>**コマンドライン**から表を表示したり、CSV、JSON、SQLを書き出したりできます。
- **The `nihon-name-generator` API** (`generateSurnames`, `generateGivenNames`, `generateFullNames`, `searchNames`, `getAvailableTags`, `getStats`) and a faker-style `fakerPerson()`, so it can stand in for either.
  <br>**`nihon-name-generator` のAPI**（`generateSurnames`、`generateGivenNames`、`generateFullNames`、`searchNames`、`getAvailableTags`、`getStats`）と、faker と同じように使える `fakerPerson()` があり、どちらの代わりにも使えます。
- TypeScript, ESM, no runtime dependencies, Node 22+ and every modern browser.
  <br>TypeScriptとESMに対応し、実行時の依存パッケージはありません。Node 22以降と、すべての最新ブラウザで動きます。

### Compared with nihon-name-generator / nihon-name-generator との比較

Measured on 2026-12-07 (theirs from version 1.0.0's `lib/database.js`; ours from `data/stats.json`).

2026-12-07に測定しました。比較先はバージョン1.0.0の `lib/database.js`、Nanori は `data/stats.json` の値です。

| | nihon-name-generator 1.0.0 | nanori |
|---|---|---|
| Family names<br>名字 | 331 rows, 266 different<br>331行、266種類 | 2,000 in the main import, 9,234 in `/full`<br>メインのエントリに2,000件、`/full` に9,234件 |
| Given names<br>下の名前 | 2,106 rows, some made by joining kanji (十広, 不二博)<br>2,106行。一部は漢字をつなぎ合わせたもの（十広、不二博） | 3,023 in the main import, 14,553 in `/full`, all carried by real people<br>メインのエントリに3,023件、`/full` に14,553件。どれも実在する人が持つ名前 |
| Picked by how common<br>よくある名前ほど出やすい | no (佐藤 as likely as the rarest)<br>いいえ（佐藤と最も珍しい名字が同じ確率で出ます） | yes, with `rarity`<br>はい（`rarity` で指定） |
| Seed<br>シード値 | no<br>なし | yes<br>あり |
| Readings per written name<br>一つの表記に対する読み方 | one<br>一つ | all that real people use (25 ways to write きよし Kiyoshi)<br>実在する人が使うものすべて（きよし Kiyoshi の書き方は25通り） |
| Romaji<br>ローマ字 | without long vowels (Sato)<br>長音記号なし（Sato） | Hepburn with marks, ASCII and passport<br>長音記号付きのヘボン式、ASCII、パスポート式 |
| Katakana, half-width katakana<br>カタカナ・半角カタカナ | no<br>なし | yes<br>あり |
| Per-kanji reading and meaning<br>漢字一字ごとの読みと意味 | no<br>なし | yes<br>あり |
| Era or birth year<br>時代や出生年 | no<br>なし | by decade, 1870s on<br>1870年代以降の年代別 |
| Tags<br>タグ | 8 | 20 themes<br>20種類のテーマ |
| Count per call<br>一度に作る件数 | at most 10<br>最大10件 | any (10,000 in under 0.1 s)<br>任意の件数（10,000件を0.1秒未満で生成） |
| Unique people, families, CSV/JSON/SQL, CLI<br>重複しない人物、家族、CSV/JSON/SQL、CLI | no<br>なし | yes<br>あり |
| Name helpers (split, convert, sort, validate)<br>名前を扱う機能（分割、変換、並べ替え、確認） | no<br>なし | yes<br>あり |
| Types<br>型 | no<br>なし | TypeScript |
| Module<br>モジュール | CommonJS | ESM (and `require` on Node 22+)<br>ESM（Node 22以降では `require` も可） |
| Size, bundled and minified (gzip)<br>バンドルしてミニファイしたサイズ（かっこ内はgzip圧縮後） | 280 KB (41 KB) | main import 321 KB (132 KB); `/full` 1.2 MB (403 KB); `toRomaji` alone 6 KB (3 KB)<br>メインのエントリは321 KB（132 KB）、`/full` は1.2 MB（403 KB）、`toRomaji` のみは6 KB（3 KB） |

## Use it in your project / プロジェクトで使う

### Install / インストール

```sh
npm install @johnmorrisdotca/nanori
```

The main import holds the most common names and stays small; import `@johnmorrisdotca/nanori/full` for every name, and `@johnmorrisdotca/nanori/jmnedict` for dictionary look-ups. `/kana` and `/romaji` hold the converters alone.

メインのエントリには特によくある名前が入っていて、サイズは小さめです。すべての名前を使うには `@johnmorrisdotca/nanori/full`、辞書を引くには `@johnmorrisdotca/nanori/jmnedict` をインポートしてください。`/kana` と `/romaji` には変換機能だけが入っています。

### In a page, from a CDN / CDNからページで使う

A plain page needs no build step: import the module from jsDelivr (or unpkg) and write the names.

ふつうのページならビルドは不要です。jsDelivr（または unpkg）からモジュールをインポートして、名前を表示します。

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Nanori from jsDelivr</title>
  </head>
  <body>
    <ul id="people" lang="ja"></ul>
    <script type="module">
      import { people } from "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/nanori/dist/index.js";

      const items = people({ count: 5, seed: "demo", today: "2026-12-07" }).map((one) =>
        Object.assign(document.createElement("li"), { textContent: `${one.name.kanji} ${one.name.romaji}` }),
      );
      document.querySelector("#people").replaceChildren(...items);
    </script>
  </body>
</html>
```

`/kana` and `/romaji` are small files of their own, so a page that only converts kana loads a few kilobytes: `https://unpkg.com/@johnmorrisdotca/nanori/dist/kana.js` and `.../romaji.js`.

`/kana` と `/romaji` はそれぞれ小さなファイルです。かなの変換だけをするページなら、読み込みは数キロバイトで済みます。URLは `https://unpkg.com/@johnmorrisdotca/nanori/dist/kana.js` と `.../romaji.js` です。

### With a bundler: Vite and webpack / バンドラーを使う場合（Viteとwebpack）

Import it like any package; the bundler keeps only what the page uses. With Vite:

ほかのパッケージと同じようにインポートできます。バンドラーはページで使う部分だけを残します。以下は Vite での例です。

```ts
import { people } from "@johnmorrisdotca/nanori";

const items = people({ count: 5, seed: "demo", today: "2026-12-07" }).map((one) =>
  Object.assign(document.createElement("li"), { textContent: `${one.name.kanji} ${one.name.romaji}` }),
);
document.querySelector("#people")!.replaceChildren(...items);
```

webpack takes the same import (see [docs/guides/bundlers.md](docs/guides/bundlers.md) for its config).

webpack でも同じようにインポートできます。設定は [docs/guides/ja/bundlers.md](docs/guides/ja/bundlers.md) をご覧ください。

### React, Vue, Svelte and Angular / React、Vue、Svelte、Angular

The names come back at once, with no `await`, so a component computes them in one line. React:

名前はすぐに返り、`await` が不要なので、コンポーネントの中で1行で作れます。以下は React での例です。

```tsx
import { people } from "@johnmorrisdotca/nanori";
import { useMemo } from "react";

export function PeopleList({ seed }: { seed: string }) {
  const rows = useMemo(() => people({ count: 5, seed, today: "2026-12-07" }), [seed]);
  return (
    <ul id="people" lang="ja">
      {rows.map((one) => (
        <li key={one.name.kanji + one.name.hiragana}>
          {one.name.kanji} {one.name.romaji}
        </li>
      ))}
    </ul>
  );
}
```

Vue:

Vue での例です。

```vue
<script setup lang="ts">
import { people } from "@johnmorrisdotca/nanori";
import { computed } from "vue";

const props = defineProps<{ seed: string }>();
const rows = computed(() => people({ count: 5, seed: props.seed, today: "2026-12-07" }));
</script>

<template>
  <ul id="people" lang="ja">
    <li v-for="one in rows" :key="one.name.kanji + one.name.hiragana">{{ one.name.kanji }} {{ one.name.romaji }}</li>
  </ul>
</template>
```

Svelte:

Svelte での例です。

```svelte
<script lang="ts">
import { people } from "@johnmorrisdotca/nanori";

let { seed }: { seed: string } = $props();
const rows = $derived(people({ count: 5, seed, today: "2026-12-07" }));
</script>

<ul id="people" lang="ja">
  {#each rows as one (one.name.kanji + one.name.hiragana)}
    <li>{one.name.kanji} {one.name.romaji}</li>
  {/each}
</ul>
```

Angular:

Angular での例です。

```ts
import { Component, Input, type OnChanges, signal } from "@angular/core";
import { type Person, people } from "@johnmorrisdotca/nanori";

@Component({
  selector: "app-people-list",
  standalone: true,
  template: `
    <ul id="people" lang="ja">
      @for (one of rows(); track one.name.kanji + one.name.hiragana) {
        <li>{{ one.name.kanji }} {{ one.name.romaji }}</li>
      }
    </ul>
  `,
})
export class PeopleListComponent implements OnChanges {
  @Input() seed = "demo";
  readonly rows = signal<readonly Person[]>(this.make());

  ngOnChanges(): void {
    this.rows.set(this.make());
  }

  private make(): Person[] {
    return people({ count: 5, seed: this.seed, today: "2026-12-07" });
  }
}
```

All four are in [docs/guides/frameworks.md](docs/guides/frameworks.md), with server rendering for React.

4つの例はすべて [docs/guides/ja/frameworks.md](docs/guides/ja/frameworks.md) にあります。React のサーバー側でのレンダリングも載っています。

### In an iframe / iframeに埋め込む

A site that cannot run script puts the embed page in an `<iframe>`; its address says which people to draw (`count`, `era`, `gender`, `kind`, `seed`, `lang`, `theme`).

スクリプトを動かせないサイトでは、埋め込み用ページを `<iframe>` に入れます。どのような人物データを表示するかは、URLで指定します（`count`、`era`、`gender`、`kind`、`seed`、`lang`、`theme`）。

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Nanori in an iframe</title>
  </head>
  <body>
    <iframe
      src="https://johnmorrisdotca.github.io/nanori/embed.html?count=3&era=showa&gender=female&seed=guide&lang=en"
      title="Three women of the Showa era"
      width="360"
      height="420"
      loading="lazy"
      style="border: 0"
    ></iframe>
  </body>
</html>
```

The demo's "Put it in your page" tab writes this, and the code for every way above, for the names you choose.

デモの「ページに入れる」タブでは、選んだ名前に合わせて、このコードと、ここまでに紹介したすべての方法のコードを作れます。

### TypeScript and Node / TypeScriptとNode

The types ship with the package (`Person`, `PersonOptions`, `Era` and the rest), and a wrong option is a compile error:

型はパッケージに含まれています（`Person`、`PersonOptions`、`Era` など）。誤ったオプションを渡すとコンパイルエラーになります。

```ts
import { checkGivenName, type Era, type Person, type PersonOptions, people } from "@johnmorrisdotca/nanori";

const era: Era = "showa";
const options: PersonOptions = { seed: "typed", era, gender: "female", today: "2026-12-07" };
const first: Person | undefined = people({ count: 3, ...options })[0];
console.log(first?.name.kanji, first?.birthYear, checkGivenName("翔太").ok);

export function refused(): void {
  // @ts-expect-error "heian" is not an era
  void people({ era: "heian" });
}
```

On Node 22 and later the same import runs as it is, and `require` works too.

Node 22以降では同じインポートがそのまま動き、`require` も使えます。

```js
import { people } from "@johnmorrisdotca/nanori";

for (const one of people({ count: 3, seed: "demo", today: "2026-12-07" })) console.log(one.name.kanji, one.name.romaji);
```

## Examples / 使用例

People for a test database:

テスト用データベースに入れる人物データを作ります。

```ts
import { people, toSQL } from "@johnmorrisdotca/nanori";

const seed = people({ count: 200, seed: "db-seed", today: "2026-12-07" });
const sql = toSQL(seed, { table: "users" }); // INSERT INTO users (family_kanji, given_kanji, family_kana, …) VALUES …
```

A Playwright or Storybook fixture that never changes:

Playwright や Storybook で使う、毎回同じテストデータを用意します。

```ts
import { person } from "@johnmorrisdotca/nanori";

export const customer = person({ seed: "checkout-test", gender: "female", today: "2026-12-07", datasetVersion: "645f128c2d5564c1" });
// fill the form with customer.family.kanji, customer.given.kanji, customer.family.katakana, customer.given.katakana
```

In place of faker's ja locale:

faker の日本語ロケールの代わりに使います。

```ts
import { fakerPerson } from "@johnmorrisdotca/nanori";

const fake = fakerPerson({ seed: 42 });
fake.lastName();                  // "小林"
fake.firstName("female");         // "智恵"
fake.fullName({ sex: "male" });   // "上田 哲也"
```

Supply a `random` function in place of `seed` to share a caller-owned random sequence. `fakerPerson` and `personStream` expect each draw to be in `[0, 1)`.

自分のコードで管理している乱数列を使うには、`seed` の代わりに `random` 関数を渡します。`fakerPerson` と `personStream` は、乱数が毎回 `[0, 1)` の範囲に入ることを前提としています。

Every way to write a name, and its readings:

名前のすべての書き方と、その読み方を調べます。

```ts
import { waysToWrite, readingsOf } from "@johnmorrisdotca/nanori/full";

waysToWrite("Kiyoshi").map((s) => s.kanji); // ["清", "潔", "清志", "清司", "清史", "澄", …] (25), most common first
readingsOf("翔").map((s) => s.hiragana);     // ["しょう", "かける", "つばさ"]
readingsOf("中島").map((s) => s.hiragana);   // ["なかじま", "なかしま"]
```

Handling a name typed into a form:

フォームに入力された名前を扱います。

```ts
import { splitName, splitNameCandidates, checkReading, checkGivenName, toKatakana, normalizeWidth, sortByReading } from "@johnmorrisdotca/nanori";

splitName("山田太郎");            // { family: "山田", given: "太郎", familyReading: "やまだ", givenReading: "たろう", confidence: 1 }
splitName("山田太郎", "やまだじろう"); // { family: "山田", given: "太郎", reading: "mismatch", confidence: 0.5 }: no reading is made up
splitNameCandidates("平松雄").abstention; // "ambiguous", with both plausible boundaries in candidates
checkReading("翔太", "しょうた"); // { verdict: "known", parts: [{ char: "翔", reading: "しょう" }, { char: "太", reading: "た" }] }
checkGivenName("髙子");           // { ok: false, problems: [{ char: "髙", reason: "not on the jōyō or jinmeiyō lists" }] }
toKatakana(normalizeWidth("ﾔﾏﾀﾞ")); // "ヤマダ"
sortByReading(rows, (r) => r.family.hiragana); // gojūon order
```

Hard real names for testing a form:

入力フォームで問題になりやすい実在の名前を使ってテストします。

```ts
import { edgeCases } from "@johnmorrisdotca/nanori";

for (const { case: why, name } of edgeCases()) console.log(why, name.kanji, name.romaji);
// an old or variant kanji form (異体字) 齋藤 Saitō; a one-kanji family name 森 Mori; the repeat mark 々 佐々木 Sasaki; …
```

Formatting:

名前の書式を整えます。

```ts
import { formatName, ruby, person } from "@johnmorrisdotca/nanori";

const p = person({ seed: 1, today: "2026-12-07" });
formatName(p, { part: "family", honorific: "san" }); // "前田さん"
formatName(p, { script: "romaji" });                  // "Kunihiko Maeda" (Western order for romaji and ascii)
formatName(p, { script: "passport" });                // "MAEDA KUNIHIKO" (family first, as on a passport; order: "western" to swap)
ruby(p.family);                                       // "<ruby>前<rt>まえ</rt>田<rt>だ</rt></ruby>"
```

The command line:

コマンドラインから使います。

```sh
npx @johnmorrisdotca/nanori --count 20 --gender female --era showa --seed x
npx @johnmorrisdotca/nanori --count 1000 --format csv --seed fixtures --today 2026-12-07 > people.csv
npx @johnmorrisdotca/nanori ways Haruto --full
npx @johnmorrisdotca/nanori split 佐藤健太
```

## Python / Python版

The same names and helpers for Python 3.10 and later, with no dependencies, the same people for the same seed, and a provider for Faker. See [python/README.md](python/README.md) and the [Python guide](docs/guides/python.md).

同じ名前データと機能を Python 3.10 以降でも使えます。ほかのパッケージは不要で、同じシード値なら同じ人が出ます。Faker 用のプロバイダーもあります。[python/README.md](python/README.md) と [Python のガイド](docs/guides/ja/python.md)をご覧ください。

```sh
pip install nanori-names   # import nanori
```

```python
import nanori

print(nanori.person(seed="demo", today="2026-12-07").name.kanji)  # 永野 貴子
```

## API / APIリファレンス

Every function takes one options object; every option is optional.

どの関数もオプションオブジェクトを一つ受け取り、各オプションは省略できます。

| Function / 関数 | Gives / 戻り値 |
|---|---|
| `person(options?)` | one `Person`: `family`, `given`, `gender`, `name` (each script), `birthDate`, `birthYear`, `age`<br>1人分の `Person`。`family`、`given`、`gender`、`name`（各表記）、`birthDate`、`birthYear`、`age` |
| `people(options?)` | `count` people (10), unique by default, `femaleShare` (0.5) kept exactly<br>`count` 人分（既定は10人）。既定では名前が重複せず、女性の割合は `femaleShare`（既定は0.5）どおり |
| `personStream(options?)` | a function giving the next person on each call<br>呼び出すたびに次の人物データを返す関数 |
| `family(options?)` | `{ family, parents, children }` sharing one family name<br>同じ名字を共有する `{ family, parents, children }` |
| `surname`, `surnames`, `givenName`, `givenNames` | names alone<br>名前だけ |
| `waysToWrite(reading)`, `readingsOf(written)` | spellings, most common first<br>よくある順に並べた表記 |
| `search(query)` | names by kanji, kana, romaji or meaning<br>漢字、かな、ローマ字、意味で探した名前 |
| `kanjiInfo(char)`, `kanjiList(char)` | meaning, strokes, list (`joyo`, `jinmeiyo`, `other`), name readings<br>意味、画数、漢字の区分（`joyo`、`jinmeiyo`、`other`）、名前での読み方 |
| `splitName(full, reading?)`, `splitNameCandidates(full, reading?)`, `checkReading(written, furigana)`, `checkGivenName(text)` | name handling<br>名前を扱う機能 |
| `findNames(query)`, `tagsOfName(name)`, `nameTagsMatching(query)`, `NANORI_TAGS` from `/tags`<br>`/tags` の `findNames(query)`、`tagsOfName(name)`、`nameTagsMatching(query)`、`NANORI_TAGS` | names by kind, one name's tags, the tags a phrase names and the tag list; loads the full set<br>種類で探した名前、一つの名前のタグ、語句が指すタグ、タグの一覧（すべての名前を読み込みます） |
| `formFixtures()` from `/fixtures`<br>`/fixtures` の `formFixtures()` | optional bundles for rare kanji, kana widths, ambiguous readings and sort order<br>珍しい漢字、かなの全角と半角、複数の読み方、並べ替え順を試すための追加テストデータ一式 |
| `toStandardForms`, `sameName` | old kanji forms (髙 → 高)<br>旧字体の処理（髙 → 高） |
| `edgeCases()` | hard real names for tests<br>テスト用の、扱いが難しい実在の名前 |
| `formatName`, `ruby`, `toRows`, `toCSV`, `toJSON`, `toSQL` | output<br>出力 |
| `toHiragana`, `toKatakana`, `toHalfWidthKatakana`, `normalizeWidth`, `normalizeKana`, `compareReadings`, `sortByReading` | kana<br>かな |
| `toRomaji(kana, style)`, `fromRomaji`, `romajiKey` | romaji<br>ローマ字 |
| `stats()` | counts<br>件数 |

`toRomaji` accepts `"modified-hepburn"` (macrons), `"hepburn-passport"`, `"kunrei"`, `"nihon-shiki"`, `"ascii"` and `"keyboard"` (typed readings such as `toukyou` for とうきょう). The earlier names `"hepburn"` and `"passport"` are aliases. See [Names in forms](docs/guides/names-in-forms.md#kana-and-romaji) for the spelling rules. `normalizeKana` gives the full-width hiragana used to match readings, including expanded repeat marks.

`toRomaji` は `"modified-hepburn"`（長音記号付き）、`"hepburn-passport"`、`"kunrei"`、`"nihon-shiki"`、`"ascii"`、`"keyboard"`（「とうきょう」を `toukyou` と打つような入力用の表記）を受け付けます。以前の名前 `"hepburn"` と `"passport"` も別名として使えます。表記の決まりは [フォームの名前](docs/guides/ja/names-in-forms.md#かなとローマ字) をご覧ください。`normalizeKana` は、読みの照合に使う全角ひらがなを返します。繰り返し記号は、繰り返される文字に置き換えます。

Options: `seed`, `gender` (`male`, `female`, `unisex`, `any`), `era` (`meiji`, `taisho`, `showa`, `heisei`, `reiwa`), `decade` (1950), `born` (`{ from, to }`, default 1950 to 2007), `rarity`, `region`, `length` (characters), `themes`, `widen` (default true: when the years asked for are thin in the data, take given names from the nearest decades; false to refuse), `today` (the date ages count to and no birth date passes: `"YYYY-MM-DD"`, or a `Date` read as the day it is in Japan, UTC+9, so it is the same on every machine; set it for output that never changes), `avoidFamous` (default true), `exclude` (written full names never to give). `people` adds `count`, `femaleShare` and `unique` (`true`, `"written"` or `false`). `gender` picks the given names: `"unisex"` gives names borne by both, and each person is still male or female, drawn by how the name's bearers are split; in `family()` it applies to the children.

オプションは `seed`、`gender`（`male`、`female`、`unisex`、`any`）、`era`（`meiji`、`taisho`、`showa`、`heisei`、`reiwa`）、`decade`（1950）、`born`（`{ from, to }`、既定では1950年から2007年）、`rarity`、`region`、`length`（文字数）、`themes`、`widen`（既定の `true` は、指定した年にデータが少ないと近い年代から下の名前を選びます。`false` にすると近い年代は使わず、エラーになります）、`today`（年齢を数える基準日で、この日より後の生年月日は出ません。`"YYYY-MM-DD"` か `Date` を渡せます。`Date` はどのマシンでも同じ結果になるよう日本時間のUTC+9で日付を読み取ります。結果を変えたくない場合は指定してください）、`avoidFamous`（既定は `true`）、`exclude`（出力から除くフルネームの表記）です。`people` ではさらに `count`、`femaleShare`、`unique`（`true`、`"written"`、`false`）を指定できます。`gender` は下の名前を選ぶ条件です。`"unisex"` では男女ともに持つ名前が選ばれ、一人ひとりの性別は、その名前を持つ人の男女比に応じて決まります。`family()` では子どもに適用されます。

Eras are exact (`ERAS`): Meiji 1868-10-23 to 1912-07-30, Taishō 1912-07-30 to 1926-12-25, Shōwa to 1989-01-07, Heisei 1989-01-08 to 2019-04-30, Reiwa from 2019-05-01 through `today`; a birth date always falls inside the era, decade or years asked for.

元号の期間は正確な日付で区切っています（`ERAS`）。明治は1868-10-23から1912-07-30、大正は1912-07-30から1926-12-25、昭和は1989-01-07まで、平成は1989-01-08から2019-04-30、令和は2019-05-01から `today` までです。生年月日は必ず、指定した元号、年代、または年の範囲に入ります。

Name objects are shared and frozen: copy one before changing it. Errors are `RangeError`s that say what was wrong and what is allowed.

名前のオブジェクトは共有されていて、変更できないように固定されています。変更するには、先にコピーしてください。エラーは `RangeError` で、何が誤っていて、何が指定できるかを示します。

## Theming / テーマ設定

The package draws nothing; the demo uses the family's stylesheet.

パッケージ自体は何も描画しません。デモには、関連パッケージで共通のスタイルシートを使っています。

## Limits / 制限

- The counts are of notable people in Wikidata, not the whole population: there are more men than women and more people born 1920 to 1990. Family names follow the population well. **Given names after 2010 are thin, and no free-to-reuse source of recent names exists** (the yearly rankings forbid copying), so `era: "reiwa"` takes names from the 2000s, the nearest decades with enough people (the birth dates stay in the years asked for); `widen: false` refuses instead. [docs/coverage.md](docs/coverage.md) has the measurements.
  <br>集計対象は Wikidata に載っている著名な人に限られます。男性が女性より多く、1920年から1990年に生まれた人が前後の時期より多くなっています。名字の割合は実際の人口の分布によく合います。**2010年以降の下の名前のデータは少なく、最近の名前を自由に再利用できる出どころはありません**（年ごとのランキングはコピーを禁じています）。そのため、`era: "reiwa"` では、十分な人数がいる最も近い年代である2000年代から名前を選びます（生年月日は指定された年の範囲に入ります）。`widen: false` を指定すると、この場合はエラーになります。測定結果は [docs/coverage.md](docs/coverage.md) にあります。
- Pen and stage names are left out where Wikidata records the person's birth name or pseudonym; some remain where it does not.
  <br>Wikidata に生まれたときの名前や別名が記録されている場合は、筆名や芸名を除いています。記録がない場合は、一部が残っています。
- A name read as a whole (熟字訓 jukujikun: 明日香 Asuka, 長谷川 Hasegawa) has no per-kanji split; `parts[i].reading` is null and its furigana spans the whole name.
  <br>熟字訓のように名前全体で一つの読みになる場合（明日香 Asuka、長谷川 Hasegawa）、読みは漢字一字ずつには分かれません。`parts[i].reading` は null になり、ふりがなは名前全体に付きます。
- Meanings are Unihan's short English glosses, in both languages.
  <br>どちらの言語でも、漢字の意味は Unihan にある短い英語の説明で表示します。
- Ages count to today unless `today` is given, so output with a seed but no `today` changes age on birthdays.
  <br>`today` を省くと、年齢は今日の日付で計算します。シード値を指定しても、`today` がなければ誕生日が来るたびに年齢が変わります。
- **How common** (`rarity`) means how many notable people in Wikidata carry a name, not a census: close for family names, rougher for given names, and thinnest after 2000.
  <br>**珍しさ**（`rarity`）は、Wikidata に載っている著名な人のうち何人がその名前を持つかで決まり、国勢調査の数は使いません。名字は実際の割合に近く、下の名前はおおよその目安です。2000年以降はデータが最も少なくなります。
- **`widen: false`** promises names with counted bearers in the decades the years touch, not on the exact days: the counts are by decade. Without it, Reiwa takes the 2000s' names.
  <br>**`widen: false`** で保証されるのは、指定した年を含む年代に、その名前を持つ人がいることです。集計は年代別なので、日付単位では保証されません。これを指定しないと、令和では2000年代の名前を使います。
- **Romaji and boundaries.** Name spellings join long vowels only inside one kanji's reading. A reading given as one string cannot show where the kanji meet, so `toRomaji("まつうら", "passport")` is `MATSURA` while `toRomaji(["まつ", "うら"], "passport")` (松浦) is `MATSUURA`; names from the data carry their split and are right.
  <br>**ローマ字と漢字の区切り。** 名前をローマ字で書くときは、同じ漢字の読みの中にある母音だけをつなげて長音として扱います。読みを一つの文字列で渡すと漢字の区切りが分からないので、`toRomaji("まつうら", "passport")` は `MATSURA`、`toRomaji(["まつ", "うら"], "passport")`（松浦）は `MATSUURA` になります。データに含まれる名前には区切りが記録されていて、正しく変換されます。
- **Famous names.** The check covers living people in the source with Wikipedia articles in 12 or more languages whose full name the data can make: 3,092 names for the main import and 2,150 more for `/full`, stored as hashes, not names. It compares written names, so another reading does not slip through, and takes common variant spellings (辺 and 邉, 吉 and 𠮷, 佐々木 and 佐佐木) as one. Someone less famous (articles in one or two languages) or missing from Wikidata is not covered, which keeps the main import small; `exclude` is there for those.
  <br>**著名人の名前。** 元データにいる存命の人のうち、Wikipedia に12言語以上の記事があり、フルネームを生成できる人の名前を確認します。メインのエントリでは3,092件、`/full` ではさらに2,150件を、名前の代わりにハッシュ値で保存しています。表記を比べるので、読みが違っても除外されます。よくある書き方の違い（辺と邉、吉と𠮷、佐々木と佐佐木）は同じ表記とみなします。記事が1、2言語にしかないような知名度の低い人や Wikidata に載っていない人は対象外にして、メインのエントリのサイズを抑えています。そのような名前は `exclude` で除外できます。
- **Readings and the law.** Since 26 May 2025 the family register (戸籍 koseki) records a reading, which must be one generally accepted for the name's characters. `checkReading` says "unlikely" for a reading its data does not support; that is a prompt to ask the person, not a legal ruling.
  <br>**読み方と法律。** 2025年5月26日から、戸籍には名前の読み方が記載されます。読み方は、名前の文字の読み方として一般に認められているものである必要があります。`checkReading` は、手元のデータで裏付けられない読みを `"unlikely"` と判定します。本人に確かめる目安として使ってください。法的な判断にはなりません。

## Accessibility / アクセシビリティ

The demo's choices are buttons in rows with pressed states, its tabs are tabs, and results update in a live region. Ruby furigana are real `<ruby>` elements.

デモの選択肢は横に並んだボタンで、選んでいるものは押された状態になります。タブはタブとして認識されます。結果はライブリージョンで更新されます。ルビのふりがなには実際の `<ruby>` 要素を使っています。

## Browser and runtime support / 対応ブラウザと実行環境

Node 22 and later (ESM and `require`), and every browser that runs ES2022.

Node 22以降（ESMと `require`）と、ES2022を実行できるすべてのブラウザで使えます。

## Languages / 対応言語

The demo is in English and Japanese; every Japanese string is listed beside its English in [docs/strings-ja.md](docs/strings-ja.md). Names are Japanese with romaji.

デモは英語と日本語に対応しています。[docs/strings-ja.md](docs/strings-ja.md) には日本語の文言がすべて、対応する英語と並べて載っています。名前は日本語で、ローマ字も付きます。

## Roadmap / 今後の予定

- Given names after 2010, if the owners of a yearly ranking give permission.
  <br>年ごとのランキングの権利者から許可が得られれば、2010年以降の下の名前を追加します。

## Architecture / 仕組み

`scripts/fetch-sources.mjs` downloads the raw sources outside the repository; `scripts/build-data.mjs` turns them into text tables in `src/data/`; `src/nanori.ts` reads a table on first use and picks by weight with a seeded generator. [docs/design.md](docs/design.md) says why.

`scripts/fetch-sources.mjs` は元のデータをリポジトリの外にダウンロードします。`scripts/build-data.mjs` は、そのデータを `src/data/` に置くテキストの表に変換します。`src/nanori.ts` は初めて使うときに表を読み、シード値を使う生成器で、出やすさの重みに応じて名前を選びます。この仕組みにした理由は [docs/design.md](docs/design.md) にあります。

<a name="the-name"></a>

## The name / 名前について

名乗り (nanori) is "giving one's name", and nanori are the kanji readings used only in names, which is what this package is full of.

「名乗り」（nanori）は自分の名前を告げることです。また、人の名前だけに使われる漢字の読みも「名乗り」といい、このパッケージにはそうした読みがたくさん入っています。

## Where it comes from, and where it is used / 出どころと使われている場所

Names from Wikidata (CC0); kanji meanings, strokes and lists from Unihan; the opt-in dictionary from JMnedict. Every source and what was taken is in [NOTICE.md](NOTICE.md) and [docs/provenance.md](docs/provenance.md).

名前は Wikidata（CC0）、漢字の意味、画数、一覧は Unihan、必要なときだけ読み込む辞書は JMnedict のデータを使っています。すべての出どころと、そこから取ったデータは [NOTICE.md](NOTICE.md) と [docs/provenance.md](docs/provenance.md) に載っています。

### The family / 関連パッケージ

<!-- family:start (made by kazoku-family-readme from @johnmorrisdotca/kazoku-ui/family-template; change that, not this) -->
Nanori is one of a family of small packages, all made for the same site. [See them all](https://johnmorrisdotca.github.io/).
Each is at [github.com/johnmorrisdotca](https://github.com/johnmorrisdotca) or [github.com/spxis](https://github.com/spxis). Each is MIT unless it says otherwise.

Nanori は、同じサイトのために作られた小さなパッケージのファミリーの一つです。すべてのパッケージは[一覧ページ](https://johnmorrisdotca.github.io/)で見られます。どのパッケージも上の2つのアカウントのどちらかにあります。特に書かれていなければ、ライセンスは MIT です。

**Look-ups / 辞典・データ**

- [Bushu](https://github.com/johnmorrisdotca/bushu) (部首), [demo](https://johnmorrisdotca.github.io/bushu/): find a kanji by its parts.
  漢字を部品から探す。
- [Darekana](https://github.com/johnmorrisdotca/darekana) (誰かな), [demo](https://johnmorrisdotca.github.io/darekana/): Japanese family names looked up.
  日本の名字を調べる。
- [Jisho](https://github.com/johnmorrisdotca/jisho) (辞書), [demo](https://johnmorrisdotca.github.io/jisho/): Japanese words and kanji.
  日本語の単語と漢字。
- [Kinshu](https://github.com/johnmorrisdotca/kinshu) (金種), [demo](https://johnmorrisdotca.github.io/kinshu/): currencies, cash and exchange rates.
  通貨、現金、為替レート。
- [Kotoba](https://github.com/johnmorrisdotca/kotoba) (言葉), [demo](https://johnmorrisdotca.github.io/kotoba/): word lists and word-game rules.
  単語リストとことば遊びのルール。
- [Kuni](https://github.com/johnmorrisdotca/kuni) (国), [demo](https://johnmorrisdotca.github.io/kuni/): countries and their regions.
  世界の国と行政区画。
- [Meigen Sports](https://github.com/johnmorrisdotca/meigen-sports) (名言), [demo](https://johnmorrisdotca.github.io/meigen-sports/): sports quotations and history.
  スポーツの名言と歴史。
- [Nanori](https://github.com/johnmorrisdotca/nanori) (名乗り), [demo](https://johnmorrisdotca.github.io/nanori/): Japanese names for test data.
  テストデータ用の日本人の名前。

**Games / ゲーム**

- [Domino](https://github.com/johnmorrisdotca/domino) (ドミノ), [demo](https://johnmorrisdotca.github.io/domino/): dominoes and Mexican Train.
  ドミノとメキシカントレイン。
- [Gunjin](https://github.com/johnmorrisdotca/gunjin) (軍人), [demo](https://johnmorrisdotca.github.io/gunjin/): hidden-rank strategy games.
  駒の階級を隠して遊ぶ戦略ゲーム。
- [Hitotsu](https://github.com/johnmorrisdotca/hitotsu) (一つ), [demo](https://johnmorrisdotca.github.io/hitotsu/): a coloured-card shedding game.
  色つきのカードを出し切るゲーム。
- [Houseki](https://github.com/johnmorrisdotca/houseki) (宝石), [demo](https://johnmorrisdotca.github.io/houseki/): gem matching puzzles.
  宝石をそろえるパズル。
- [Jarajara](https://github.com/johnmorrisdotca/jarajara) (ジャラジャラ), [demo](https://johnmorrisdotca.github.io/jarajara/): mahjong tiles as SVG.
  SVG の麻雀牌。
- [Jirai](https://github.com/johnmorrisdotca/jirai) (地雷), [demo](https://johnmorrisdotca.github.io/jirai/): minesweeper with no guessing.
  当てずっぽうに頼らず解けるマインスイーパー。
- [Karakuri](https://github.com/johnmorrisdotca/karakuri) (からくり), [demo](https://johnmorrisdotca.github.io/karakuri/): eight hyper-casual puzzles.
  手軽に遊べる8種類のパズル。
- [Kazu](https://github.com/johnmorrisdotca/kazu) (数), [demo](https://johnmorrisdotca.github.io/kazu/): Sudoku and other number puzzles.
  ナンプレなどの数字パズル。
- [Korokoro](https://github.com/johnmorrisdotca/korokoro) (コロコロ), [demo](https://johnmorrisdotca.github.io/korokoro/): dice and their odds.
  ダイスと出目の確率。
- [Kumimoji](https://github.com/johnmorrisdotca/kumimoji) (組み文字), [demo](https://johnmorrisdotca.github.io/kumimoji/): a fast crossword tile game.
  文字タイルをクロスワードのように並べて速さを競うゲーム。
- [Kyuubu](https://github.com/johnmorrisdotca/kyuubu) (キューブ), [demo](https://johnmorrisdotca.github.io/kyuubu/): a cube puzzle, 2×2 to 7×7.
  回して遊ぶキューブパズル（2×2〜7×7）。
- [Meikyuu](https://github.com/johnmorrisdotca/meikyuu) (迷宮), [demo](https://johnmorrisdotca.github.io/meikyuu/): mazes on grids of many shapes.
  さまざまな形のマスで作る迷路。
- [Narabe](https://github.com/johnmorrisdotca/narabe) (並べ), [demo](https://johnmorrisdotca.github.io/narabe/): abstract board games on one engine.
  一つのエンジンで動くアブストラクトゲーム。
- [Sugoroku](https://github.com/johnmorrisdotca/sugoroku) (双六), [demo](https://johnmorrisdotca.github.io/sugoroku/): backgammon and its variants.
  バックギャモンとその派生ルール。
- [Suido](https://github.com/johnmorrisdotca/suido) (水道), [demo](https://johnmorrisdotca.github.io/suido/): a pipe puzzle.
  パイプをつなぐパズル。
- [Tenka](https://github.com/johnmorrisdotca/tenka) (天下), [demo](https://johnmorrisdotca.github.io/tenka/): a conquest game on a real map.
  実際の地図で遊ぶ征服ゲーム。
- [Tobiishi](https://github.com/johnmorrisdotca/tobiishi) (飛び石), [demo](https://johnmorrisdotca.github.io/tobiishi/): peg solitaire.
  ペグ・ソリティア。
- [Toranpu](https://github.com/johnmorrisdotca/toranpu) (トランプ), [demo](https://johnmorrisdotca.github.io/toranpu/): playing cards and solitaire.
  トランプとソリティア。
- [Tsunagi](https://github.com/johnmorrisdotca/tsunagi) (繋ぎ), [demo](https://johnmorrisdotca.github.io/tsunagi/): a connect-the-pairs puzzle.
  線をつなぐ論理パズル。

**Drawings / 図とイラスト**

- [Chizu](https://github.com/johnmorrisdotca/chizu) (地図), [demo](https://johnmorrisdotca.github.io/chizu/): maps of the world and its regions.
  世界と各地域の地図。
- [Dougu Sports](https://github.com/johnmorrisdotca/dougu-sports) (道具), [demo](https://johnmorrisdotca.github.io/dougu-sports/): sports emblems and gear as SVG.
  SVG のスポーツのエンブレムと用具。
- [Fuda Cards](https://github.com/johnmorrisdotca/fuda-cards) (札), [demo](https://johnmorrisdotca.github.io/fuda-cards/): frames for collectible cards.
  コレクション用のカード枠。
- [Hako Devices](https://github.com/johnmorrisdotca/hako-devices) (箱), [demo](https://johnmorrisdotca.github.io/hako-devices/): computer, phone and console drawings.
  コンピューター、携帯電話、ゲーム機の図。
- [Hata](https://github.com/johnmorrisdotca/hata) (旗), [demo](https://johnmorrisdotca.github.io/hata/): flags as SVG.
  SVG の旗。
- [Kamon Crests](https://github.com/johnmorrisdotca/kamon-crests) (家紋), [demo](https://johnmorrisdotca.github.io/kamon-crests/): Japanese family crests as SVG.
  日本の家紋を SVG で。
- [Koyomi Calendars](https://github.com/johnmorrisdotca/koyomi-calendars) (暦), [demo](https://johnmorrisdotca.github.io/koyomi-calendars/): calendar icons and calendars as SVG.
  SVG のカレンダーアイコンと月間カレンダー。
- [Kyogijo Stadiums](https://github.com/johnmorrisdotca/kyogijo-stadiums) (競技場), [demo](https://johnmorrisdotca.github.io/kyogijo-stadiums/): sports venues drawn to scale.
  縮尺どおりに描いた競技場。
- [Senshu Jerseys](https://github.com/johnmorrisdotca/senshu-jerseys) (選手), [demo](https://johnmorrisdotca.github.io/senshu-jerseys/): sports jerseys and kits as SVG.
  SVG のスポーツ用ジャージとユニフォーム。
- [Taisen Brackets](https://github.com/johnmorrisdotca/taisen-brackets) (対戦), [demo](https://johnmorrisdotca.github.io/taisen-brackets/): tournament brackets as SVG.
  SVG のトーナメント表。

**Text tools / テキストツール**

- [Address Plus](https://github.com/johnmorrisdotca/address-plus) (アドレスプラス), [demo](https://johnmorrisdotca.github.io/address-plus/): address parsing and formatting.
  住所の解析と整形。
- [Dokokana](https://github.com/johnmorrisdotca/dokokana) (どこかな), [demo](https://johnmorrisdotca.github.io/dokokana/): Japanese name search.
  日本人の名前の検索。
- [Hikidashi](https://github.com/johnmorrisdotca/hikidashi) (引き出し), [demo](https://johnmorrisdotca.github.io/hikidashi/): tools for Japanese text.
  日本語の文章に使える小さなツール。
- [Kirimoji](https://github.com/johnmorrisdotca/kirimoji) (切り文字), [demo](https://johnmorrisdotca.github.io/kirimoji/): a Japanese word splitter, with readings.
  日本語の文章の分かち書きと読み。
- [Korasiku](https://github.com/johnmorrisdotca/korasiku) (コラシック), [demo](https://johnmorrisdotca.github.io/korasiku/): many terms found in a text at once.
  文章の中の多くの語をまとめて検索。
- [Ludishtein](https://github.com/johnmorrisdotca/ludishtein) (ルーディシュタイン), [demo](https://johnmorrisdotca.github.io/ludishtein/): the closest word in a list.
  いちばん近い単語の検索。

**Developer tools / 開発ツール**

- [REST in Pieces](https://github.com/spxis/rest-in-pieces) (レスト・イン・ピーシーズ), [demo](https://spxis.github.io/rest-in-pieces/): seeded test data and REST APIs.
  シード値で再現できるテストデータと REST API。
- [SumiLabu Client](https://github.com/johnmorrisdotca/sumilabu-client) (スミラブ・クライアント), [demo](https://johnmorrisdotca.github.io/sumilabu-client/): a ticket and telemetry client.
  チケットとテレメトリーのクライアント。
- [Tane](https://github.com/johnmorrisdotca/tane) (種), [demo](https://johnmorrisdotca.github.io/tane/): seeded random numbers.
  シード値で再現できる乱数。

**Fonts / フォント**

- [Asanova](https://github.com/johnmorrisdotca/asanova) (アサノヴァ), [demo](https://johnmorrisdotca.github.io/asanova/): a single-case Latin and kana display font.
  欧文大文字とかなの見出し用書体。
- [Dotastra](https://github.com/johnmorrisdotca/dotastra) (ドタストラ), [demo](https://johnmorrisdotca.github.io/dotastra/): an alphabet of bars and dots.
  棒と点だけのアルファベットのフォント。
- [Kamon Font](https://github.com/johnmorrisdotca/kamon-font) (家紋フォント), [demo](https://johnmorrisdotca.github.io/kamon-font/): Japanese family crests as a font. Not on npm yet.
  日本の家紋を収録したフォント。npm ではまだ公開していません。
- [Microma JP](https://github.com/johnmorrisdotca/michroma-jp) (ミクロマ), [demo](https://johnmorrisdotca.github.io/michroma-jp/): a wide Latin and kana display font.
  横長の欧文・かなの見出し用書体。
- [Moji Editor](https://github.com/johnmorrisdotca/moji-editor) (文字エディター), [demo](https://johnmorrisdotca.github.io/moji-editor/): an open-source glyph editor.
  フォントの字形を描くオープンソースのエディター。

**Space Program X**

- [Chikyu Earth](https://github.com/johnmorrisdotca/chikyu-earth) (地球), [demo](https://johnmorrisdotca.github.io/chikyu-earth/): a line-drawn globe.
  線画の地球儀。
- [Hoshi Stars](https://github.com/johnmorrisdotca/hoshi-stars) (星), [demo](https://johnmorrisdotca.github.io/hoshi-stars/): stars, constellations and sky maps.
  恒星、星座、星図。
- [Uchusen Rockets](https://github.com/johnmorrisdotca/uchusen-rockets) (宇宙船), [demo](https://johnmorrisdotca.github.io/uchusen-rockets/): rocket drawings and 3D views.
  ロケットの図と3D表示。
- [Wakusei Planets](https://github.com/johnmorrisdotca/wakusei-planets) (惑星), [demo](https://johnmorrisdotca.github.io/wakusei-planets/): the Sun, planets and moons.
  太陽、惑星、衛星。


**This package is Nanori.** All the demos share one header and footer and link to each other.

**このパッケージは Nanori です。** デモはすべて同じヘッダーとフッターを使っていて、どのデモからもほかのデモに移れます。
<!-- family:end -->

## Development / 開発

```sh
pnpm install
pnpm lint           # Biome, using the shared family configuration
pnpm test           # Vitest unit tests
pnpm test:coverage  # Vitest with V8 coverage floors
pnpm check          # lint, strict TypeScript, coverage, build, package and size checks
pnpm dev            # the demo on http://127.0.0.1:8425/
pnpm test:demo      # Playwright behavior, screenshots and axe, on port 8426
pnpm test:usage     # every example in examples/, built or opened as npm packs the package
pnpm docs:check     # every example in the docs, type-checked and run
pnpm refresh        # by hand, never on a timer: fetch the sources into ~/Projects/backups/nanori/<day>-sources, rebuild the data, run the quality checks, show the diff
pnpm screenshots    # take this README's pictures again, on port 8427
```

Playwright compares screenshots in the Linux x64 image used by CI. Set `NANORI_TEST_PORT` to an unused Nanori port to run in a separate checkout. On Linux, regenerate the baselines with `pnpm test:demo --update-snapshots` in the matching image.

スクリーンショットは、CIで使っている Linux x64 イメージで Playwright が比較します。別のチェックアウトで実行する場合は、`NANORI_TEST_PORT` に Nanori 用の未使用ポートを指定してください。Linux で比較の基準画像を作り直すには、同じイメージで `pnpm test:demo --update-snapshots` を実行します。

## Contributing / 開発への参加

Every name must come from a named real-name source; never join kanji to make one. See [AGENTS.md](AGENTS.md).

どの名前も、出どころを明示できる実在の名前のデータから取る必要があります。漢字をつなぎ合わせて名前を作らないでください。[AGENTS.md](AGENTS.md) をご覧ください。

## Changes / 変更履歴

See [CHANGELOG.md](CHANGELOG.md).

[CHANGELOG.md](CHANGELOG.md) をご覧ください。

## Licence / ライセンス

The code is MIT ([LICENSE](LICENSE)). The data keeps its sources' licences: names CC0 1.0 (Wikidata); kanji meanings and lists Unicode License v3 (Unihan); the `/jmnedict` entry CC BY-SA 4.0, JMnedict being the property of the Electronic Dictionary Research and Development Group, used under the Group's licence (https://www.edrdg.org/edrdg/licence.html). Show `JMNEDICT_CREDIT` wherever you show names from `/jmnedict`. As the Group's licence asks, the package carries copies of its licence and the JMnedict documentation in [LICENSES/EDRDG/](LICENSES/EDRDG). Details in [NOTICE.md](NOTICE.md).

コードは MIT です（[LICENSE](LICENSE)）。データには出どころごとのライセンスが適用されます。名前は CC0 1.0（Wikidata）、漢字の意味と一覧は Unicode License v3（Unihan）、`/jmnedict` エントリは CC BY-SA 4.0 です。JMnedict の権利は電子辞書研究開発グループ（Electronic Dictionary Research and Development Group）にあり、同グループのライセンス（https://www.edrdg.org/edrdg/licence.html）に従って使っています。`/jmnedict` の名前を表示する箇所には、必ず `JMNEDICT_CREDIT` を表示してください。同グループのライセンスに従い、そのライセンスと JMnedict のドキュメントの写しをパッケージの [LICENSES/EDRDG/](LICENSES/EDRDG) に同梱しています。詳しくは [NOTICE.md](NOTICE.md) をご覧ください。
