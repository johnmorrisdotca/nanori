---
title: "iframeで埋め込む"
section: how-to
order: 12
description: "iframeを一つ置くだけで、スクリプトなしで、生成した人をどんなページにも表示します。"
---

デモサイトには、フレームに入れるために作ったページ `embed.html` があります。URLに書かれたとおりに描画し、自分のファイル以外は何も取得しません。そのため、スクリプトも、ビルドも、埋め込む側に、スクリプトもビルドもパッケージも要りません。デモの「ページに入れる」（Put it in your page）は同じシリーズのパッケージ共通の埋め込みパネルです。元号、性別、人数を選ぶと、下のiframeと、ふつうのHTML、ESモジュール、React、Vue、Angular、Svelteで同じ呼び出しをするコードが、埋め込みページとともに表示されます。

iframeはこうなります。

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

ページは、端末の設定がダークでなければライト表示です。`theme=dark` か `theme=light` で指定することもできます。ヘッダーも操作部品もなく、人と、データの出典の一行だけが出ます。

## URLで指定できるもの

| URL | 意味 |
| --- | --- |
| `count=5` | 人数。1から24。初期値は5です。 |
| `seed=guide` | 同じシード値なら、いつも同じ人が出ます。なければ、ページを開くたびに新しいシード値になります。 |
| `era=showa` | `meiji`、`taisho`、`showa`、`heisei`、`reiwa`。なければ1950年から2007年です。 |
| `gender=female` | `female`、`male`、`unisex`。初期値は両方です。 |
| `rarity=rare` | `common`（初期値）、`mixed`、`rare`。 |
| `kind=family` | `people`（初期値）、名字だけの `family`、下の名前だけの `given`。 |
| `lang=ja` | 表示を日本語にします。初期値は英語です。 |
| `theme=dark` | 配色。なければ端末の設定に従います。 |

上の表にない値は無視されます。エラーにはなりません。

## 公開する前に

- **フレームの大きさ**： 360×420なら3人入ります。それより多いときは、フレームの中でスクロールします。
- **フレームの許可**： Content-Security-Policy（CSP）を設定しているサイトは、`frame-src` に `https://johnmorrisdotca.github.io` を入れてください。
- **自分のサーバーに置く**： デモサイトに頼りたくないときは、デモの `embed.html`、`embed.js`、`family.css`、`nanori.css` を同じ場所に並べて公開してください。
- **年齢**： ページは年齢を今日まで数えます。シード値があっても、誕生日が来れば、その人は1歳増えます。
