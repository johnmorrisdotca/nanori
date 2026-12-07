---
title: "人と家族"
section: how-to
order: 2
description: "シード値、元号、性別、珍しさ、地域、テーマ、長さを選び、家族を作ります。2010年以降生まれについて知っておくことも説明します。"
---

生成関数（`person`、`people`、`personStream`、`family`、`surname`、`surnames`、`givenName`、`givenNames`）は、どれもオプションのオブジェクトを一つ受け取ります。オプションはすべて省略できます。`person()` だけでも動きます。

## シード値

シード値は文字列か数値です。同じシード値と同じオプションなら、どのマシンでも同じ名前が出ます。`7` と `"7"` は同じシード値です。

```ts
import { people } from "@johnmorrisdotca/nanori";

const a = people({ count: 5, seed: "fixtures", today: "2026-12-07" });
const b = people({ count: 5, seed: "fixtures", today: "2026-12-07" });
console.log(JSON.stringify(a) === JSON.stringify(b));
```

`personStream` は、呼ぶたびに次の人を返す関数を返します。人を一人ずつ必要とするテストで、毎回同じ順番で同じ人を出したいときに使います。

```ts
import { personStream } from "@johnmorrisdotca/nanori";

const next = personStream({ seed: "queue", today: "2026-12-07" });
console.log(next().name.romaji, next().name.romaji, next({ gender: "female" }).name.romaji);
```

アプリと同じシード付き乱数列を使うには、`personStream` または `fakerPerson` に `random` 関数を渡します。関数は毎回、0以上1未満の数を返します。`random` は `seed` の代わりに指定します。再生成するときは、日付とデータセットを固定し、乱数の生成器を初期状態に戻してください。

## 性別

`gender` は `"female"`、`"male"`、`"unisex"`、`"any"` のどれかです。その名前を持つ人の5分の4以上が男性（女性）なら、男性（女性）の名前として数えます。`"unisex"`（男女兼用）は、男女どちらも持つ名前を選びます。`"any"` のとき、`people` は女性と男性を半分ずつ作ります。`femaleShare` で女性の割合を変えられ、その割合は正確に守られます。

```ts
import { people } from "@johnmorrisdotca/nanori";

const rows = people({ count: 20, seed: "share", femaleShare: 0.75, today: "2026-12-07" });
console.log(rows.filter((p) => p.gender === "female").length, "of", rows.length);
```

## 元号と年

下の名前は年代によって変わります。昭和には恵子や美智子、その後には翔太や陽菜がよくありました。`era` は `"meiji"`、`"taisho"`、`"showa"`、`"heisei"`、`"reiwa"` のどれかです。`decade` は `1980` のような10年区切り、`born` は年の範囲 `{ from, to }` です。生年月日もその範囲に収まり、下の名前もその頃に生まれた人が持つ名前になります。何も指定しないと、1950年から2007年生まれ（今の大人）が対象です。

```ts
import { people } from "@johnmorrisdotca/nanori";

for (const era of ["taisho", "showa", "heisei"] as const) {
  const rows = people({ count: 3, seed: "eras", era, gender: "female", today: "2026-12-07" });
  console.log(era, rows.map((p) => `${p.given.kanji} ${p.birthYear}`));
}
console.log(people({ count: 3, seed: "decade", decade: 1980, today: "2026-12-07" }).map((p) => p.birthYear));
console.log(people({ count: 3, seed: "born", born: { from: 1990, to: 1995 }, today: "2026-12-07" }).map((p) => p.birthYear));
```

`era` と `decade` は `born` より優先されます。元号の期間は日付まで正確です（`ERAS`）。令和の人は2019年5月1日から `today` までの間に生まれます。`today` より後に始まる範囲や、整数でない年を指定すると `RangeError` になります。

### データの限界：2010年以降に生まれた人

名前の数え方のもとになっているのは、Wikidataに載っている著名な人たちで、2005年以降に生まれた人は少ししかいません。年ごとの赤ちゃんの名前ランキングは、コピーが禁止されているので使っていません。ほかに、無料で使える最近の名前のデータは見つかっていません。指定した年のデータが少ないとき、初期値（`widen: true`）では、10年ずつ広げて、人数が足りる近い年代から下の名前を取ります。生年月日は、指定した年のままです。そのため、2020年生まれの子に、2000年代によくあった名前が付くことがあります。

```ts
import { people } from "@johnmorrisdotca/nanori";

const rows = people({ count: 3, seed: "reiwa", era: "reiwa", today: "2026-12-07" });
console.log(rows.map((p) => `${p.given.kanji} ${p.birthYear}`));

try {
  people({ count: 3, seed: "reiwa", era: "reiwa", widen: false });
} catch (error) {
  console.log(error instanceof RangeError, error instanceof Error && error.message);
}
```

`widen: false` にすると、広げずにエラーにして、その理由を書いた `RangeError` を投げます。計測した数字は `docs/coverage.md` にあります。

## 珍しさ

`rarity` は名前の珍しさです。`"common"`（初期値）は実際の割合に合わせるので、佐藤や鈴木はクラス名簿と同じくらい出ます。`"mixed"` は重みをならします。`"rare"` は、あまり多くない名前だけを均等に選びます。システムがまだ見たことのない名前でテストしたいときに使います。

```ts
import { people } from "@johnmorrisdotca/nanori";

for (const rarity of ["common", "mixed", "rare"] as const) {
  console.log(rarity, people({ count: 4, seed: "rarity", rarity, today: "2026-12-07" }).map((p) => p.family.kanji));
}
```

## 地域

`region` は、その地域に多い名字を選びます。`"hokkaido"`、`"tohoku"`、`"kanto"`、`"chubu"`、`"kansai"`、`"chugoku"`、`"shikoku"`、`"kyushu"`、`"okinawa"` です。`REGIONS` に一覧があります。

```ts
import { surnames } from "@johnmorrisdotca/nanori";

console.log(surnames({ count: 4, seed: "region", region: "okinawa" }).map((s) => s.kanji));
```

## テーマと長さ

名前には、漢字の意味から付けたテーマがあります。海、水、空、季節、花、植物、光、色、徳、知恵、力、平和、美、喜び、動物、土地、宝、芸術、数、生まれ順です。`themes` で一つ以上を指定でき、`length` で文字数（1から5）を絞れます。物語の登場人物の名前を考えるときに使えます。

```ts
import { givenNames } from "@johnmorrisdotca/nanori";

console.log(givenNames({ count: 5, seed: "sea", themes: ["sea"] }).map((g) => `${g.kanji} ${g.themes.join("+")}`));
console.log(givenNames({ count: 5, seed: "one", length: 1, gender: "male" }).map((g) => g.kanji));
```

## 家族

`family` は、同じ名字の親二人と子どもを作ります。下の名前は重ならず、生年も合っていて、親は子より一世代上になります。

```ts
import { family } from "@johnmorrisdotca/nanori";

const house = family({ seed: "house", children: 2, today: "2026-12-07" });
console.log(house.family.kanji);
console.log(house.parents.map((p) => `${p.given.kanji} ${p.birthYear}`));
console.log(house.children.map((p) => `${p.given.kanji} ${p.birthYear}`));
```

## 重複しない人を大量に作る

`people` は、`unique: false` にしない限り、同じ名前を同じ読みで二度出しません。1万人でも0.1秒かかりません。一つの表記に読みが二つある名前（清を「きよし」と「きよ」と読む場合など）は、読みごとに一度ずつ出ることがあります。`unique: "written"` にすると、読みが違っても同じ表記は二度出ません。`gender: "any"` のとき、女性はちょうど `round(count × femaleShare)` 人になります。

有名な人（12以上の言語のウィキペディアに記事がある、今も生きている人）と同じ漢字のフルネームは出しません。そうなったときは、読みが違っても引き直します。`avoidFamous: false` にするとこの確認をしません。`exclude` で、出したくない名前を足せます（`exclude: ["山田太郎"]`）。

```ts
import { people } from "@johnmorrisdotca/nanori";

const crowd = people({ count: 10000, seed: "crowd", today: "2026-12-07" });
console.log(crowd.length, new Set(crowd.map((p) => p.name.kanji + p.name.hiragana)).size);
```

満たせないオプション（その長さの名前がない `length` など）は `RangeError` になり、メッセージに使える値が書かれます。
