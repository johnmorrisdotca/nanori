---
title: "Python"
section: how-to
order: 13
description: "Python で Nanori を使います。同じシード値なら同じ人が出ます。日付は datetime.date で、Faker 用プロバイダーとコマンドラインもあります。"
---

## インストール

```sh
pip install nanori-names            # Python 3.10 以降
pip install "nanori-names[faker]"   # Faker 用プロバイダー付き
```

PyPIでのパッケージ名は `nanori-names` です。コードでは `nanori` を読み込みます。

ほかのパッケージは必要ありません。Linux、macOS、Windows で同じ wheel を使います。

## 人を作る

```text
import nanori

for p in nanori.people(3, seed="guide", today="2026-12-07"):
    print(p.name.kanji, p.name.katakana, p.birth_date)
```

関数や項目の名前はスネークケース（`given_names`、`split_name`、`half_width_katakana`）です。結果は変更できない dataclass で、`birth_date` は `datetime.date` です。`iter_people` を使うと、大人数を一人ずつ受け取れます。`nanori.full` には、すべての名前を使う同じ関数があります。

同じシード値を使うと、JavaScript版と同じ人が出て、すべての項目が一致します。日付が変わっても結果が変わらないようにするには、`today` も指定してください。

## Faker と一緒に使う

```text
from faker import Faker
from nanori.faker import NanoriProvider

fake = Faker("ja_JP")
fake.add_provider(NanoriProvider)
fake.seed_instance(1)
print(fake.nanori_profile(today="2026-12-07"))
```

## JavaScript版との違い

デモの画面部品は JavaScript版だけにあります。`nihon-name-generator` 用の関数と `fakerPerson` は Python版にありません。代わりに Faker 用プロバイダーを使ってください。値が正しくないと `ValueError`、存在しないオプションを指定すると `TypeError` になります。西暦1年より前と9999年より後の日付は扱えません。

関数の一覧、ほかのパッケージとの比較、ライセンスは [python/README.md](https://github.com/johnmorrisdotca/nanori/tree/main/python#readme)（英語と日本語）をご覧ください。
