# Nanori 名乗り

```python
import nanori

p = nanori.person(seed="demo", today="2026-12-07")
print(p.name.kanji, p.name.katakana, p.name.romaji, p.birth_date)
# 永野 貴子 ナガノ タカコ Nagano Takako 1974-02-26
```

Realistic Japanese people for test data, made from real family and given names, and helpers for Japanese names. No dependencies.

実在する名字と下の名前を組み合わせて、テスト用の日本人データを作るライブラリです。日本人の名前を扱う関数もあります。ほかのパッケージは必要ありません。

```sh
pip install nanori-names            # Python 3.10+
pip install "nanori-names[faker]"   # with the Faker provider
```

The package is `nanori-names` on PyPI. In code you import `nanori`.

PyPIでのパッケージ名は `nanori-names` です。コードでは `nanori` を読み込みます。

## What you get / できること

Names are picked as often as real people carry them. Each person has kanji, hiragana, katakana, half-width katakana, romaji, passport spelling, the reading and meaning of each kanji, gender, birth date and age. A birth date fits the given name: names common in the 1930s go with people born then.

名前は、実際に使う人が多いものほどよく出ます。一人ひとりに、漢字、ひらがな、カタカナ、半角カタカナ、ローマ字、パスポートのつづり、漢字ごとの読みと意味、性別、生年月日、年齢が付きます。生年月日は下の名前に合わせて決まります。たとえば1930年代に多い名前には、そのころの生年月日が付きます。

The same seed gives the same people here and in the [JavaScript package](https://github.com/johnmorrisdotca/nanori). Set `today` too, so that nothing changes with the date.

同じシード値を使うと、[JavaScript版](https://github.com/johnmorrisdotca/nanori)と同じ人が出ます。日付が変わっても結果が変わらないようにするには、`today` も指定してください。

## Make people / 人を作る

```python
import nanori

for p in nanori.people(3, seed="fixtures", today="2026-12-07"):
    print(p.name.kanji, p.gender, p.birth_date, p.age)

woman = nanori.person(seed=1, gender="female", era="showa", region="okinawa")
home = nanori.family(seed="house", children=2)
rows = nanori.to_csv(nanori.people(100, seed="csv"))

for p in nanori.iter_people(100_000, seed="big"):  # one at a time
    break
```

Options: `seed`, `gender`, `era`, `decade`, `born=(1980, 1999)`, `region`, `rarity` (`"common"`, `"mixed"`, `"rare"`), `length`, `themes`, `today`, `widen`, `avoid_famous`, `exclude`. `people` also takes `female_share` and `unique`. Full names written like a famous living person's are drawn again.

指定できるのは、`seed`、`gender`（性別）、`era`（元号）、`decade`（生まれた年代）、`born=(1980, 1999)`（生まれた年の範囲）、`region`（地方）、`rarity`（名前の珍しさ）、`length`（文字数）、`themes`（テーマ）、`today`（基準日）、`widen`（年の範囲を広げる）、`avoid_famous`（有名人の氏名を避ける）、`exclude`（出さない名前）です。`people` には `female_share`（女性の割合）と `unique`（重複の扱い）もあります。漢字が存命の有名人と同じ氏名は、選び直します。

The functions use the most common names, which load fast. `nanori.full` has the same functions over every name.

ふつうの関数は、よくある名前だけを使うので、読み込みが速いです。`nanori.full` には、すべての名前を使う同じ関数があります。

## Names people typed / 入力された名前を扱う

```python
import nanori

split = nanori.split_name("山田太郎", "やまだたろう")
print(split.family, split.given, split.confidence)

print(nanori.check_reading("翔太", "しょうた").verdict)  # known
print(nanori.same_name("髙橋", "高橋"))  # True
print(nanori.to_standard_forms("渡邊"))  # 渡辺
print(nanori.check_given_name("髙子").problems[0].reason)
print(nanori.to_romaji("さとう", "passport"))  # SATO
print(nanori.from_romaji("Jun'ichi"))  # じゅんいち
print(nanori.sort_by_reading(["わたなべ", "あべ", "さとう"], str))
print([s.kanji for s in nanori.full.ways_to_write("Haruto", kind="given")][:3])

# these three are modules of their own, imported by name
from nanori import fixtures, jmnedict, tags

print([n.kanji for n in tags.find_names("平成の名前", limit=3)])
print(fixtures.form_fixtures().rare_kanji[0].written)
print(jmnedict.dictionary_ways_to_write("はるき")[0].kanji)
```

More: `split_name_candidates`, `readings_of`, `search`, `kanji_info`, `kanji_list`, `format_name`, `ruby`, `to_json`, `to_sql`, kana conversion, and three modules you import by name: `tags` (find names by kind, such as `tags.find_names("平成の名前")`), `fixtures` (hard cases for forms) and `jmnedict` (look names up in a large dictionary).

ほかに、`split_name_candidates`（分け方の候補）、`readings_of`（読み方）、`search`（検索）、`kanji_info`、`kanji_list`（漢字の情報）、`format_name`（順番や敬称を指定して書き出す）、`ruby`（ふりがなのHTML）、`to_json`、`to_sql`、かなの変換があります。次の3つのモジュールは、`from nanori import tags` のように名前を指定して読み込みます。`tags` では種類で名前を探せます（例: `tags.find_names("平成の名前")`）。`fixtures` には入力フォームのテストに使える難しい例があり、`jmnedict` では大きな名前辞書を引けます。

## Faker

```python
from faker import Faker
from nanori.faker import NanoriProvider

fake = Faker("ja_JP")
fake.add_provider(NanoriProvider)
fake.seed_instance(1)
one = fake.nanori_profile(today="2026-12-07")
print(one["name"], one["kana_name"], one["sex"], one["birthdate"])
```

The methods are `nanori_profile`, `nanori_person`, `nanori_people` and `nanori_family`. Faker's own methods are not replaced, and `fake.seed_instance` decides the people.

追加されるメソッドは `nanori_profile`、`nanori_person`、`nanori_people`、`nanori_family` です。Faker のもともとのメソッドは置き換えません。`fake.seed_instance` でシード値を指定すると、毎回同じ人が出ます。

### Compared with Faker's ja_JP / Faker の ja_JP との比較

Faker 40.83.0 and nanori 0.1.0, Python 3.13 on an Apple silicon Mac, 2026-12-25. The method names are from [Faker's ja_JP documentation](https://faker.readthedocs.io/en/master/locales/ja_JP.html); the counts were measured over 20,000 calls.

Faker 40.83.0 と nanori 0.1.0 を、Python 3.13、Apple シリコン搭載の Mac で2026年12月25日に比べました。メソッド名は [Faker の ja_JP のドキュメント](https://faker.readthedocs.io/en/master/locales/ja_JP.html)によります。種類の数は、20,000回呼び出して数えました。

| | Faker ja_JP | nanori |
|---|---|---|
| Different family names / 名字の種類 | 50 | 8,407 (`full`) |
| Different given names / 下の名前の種類 | 51 | 12,907 (`full`) |
| Kanji, katakana and romaji that match / 漢字、カタカナ、ローマ字の対応 | one part at a time (`last_name_pair`, `first_name_pair`); `name()` and `kana_name()` draw separately / 名字か名の片方だけ（`name()` と `kana_name()` は別々に選ばれる） | whole person / 一人分すべて |
| Birth date that fits the name / 名前に合う生年月日 | no, `profile()` draws it on its own / なし（`profile()` は名前と関係なく選ぶ） | yes / あり |
| Reading and meaning of each kanji / 漢字ごとの読みと意味 | no / なし | yes / あり |
| Full names a second / 1秒あたりの氏名生成数 | about 270,000 / 約27万 (`name()`) | about 54,000 people / 約5.4万人 (`nanori.people`) |
| A whole profile a second / 1秒あたりのプロフィール生成数 | about 26,000 (`simple_profile`, with address and mail / 住所とメールアドレス付き) | about 21,000 (`nanori_profile`) |
| Addresses, companies, phone numbers and other languages / 住所、会社名、電話番号、他の言語 | yes / あり | no / なし |

Faker is faster and makes far more kinds of data. Use both: Faker for the rest, Nanori for the people.

Faker のほうが速く、作れるデータの種類もずっと多いです。両方使うのがおすすめです。人の名前は Nanori、それ以外は Faker に任せます。

## Splitting a name, compared with namedivider-python / 姓名の分割を namedivider-python と比較

[namedivider-python](https://github.com/rskmoi/namedivider-python) 0.4.2 is made for this one job, and does it better on names that are not common. Both were given the same two sets of 20,000 names with no space. The script is [compare/split.py](https://github.com/johnmorrisdotca/nanori/blob/main/python/compare/split.py).

[namedivider-python](https://github.com/rskmoi/namedivider-python) 0.4.2 は姓名分割の専用ライブラリで、珍しい名前ではこちらのほうが正確です。空白のない氏名を20,000件ずつ2組用意し、どちらのライブラリにも同じ氏名を分割させて比べました。測定に使ったスクリプトは [compare/split.py](https://github.com/johnmorrisdotca/nanori/blob/main/python/compare/split.py) です。

| Right splits / 正しく分けた割合 | Dictionary names, mostly rare / 辞書の名前（珍しい名前が中心） | Common names, from Nanori's own data / よくある名前（Nanori のデータから作成） | Names a second / 1秒あたりの件数 |
|---|---:|---:|---:|
| `nanori.split_name` | 44.5% | 91.6% | 62,000 |
| `nanori.full.split_name` | 26.5% | 100.0% | 56,000 |
| namedivider `BasicNameDivider` | 91.4% | 99.2% | 8,000 |
| namedivider `GBDTNameDivider` | 95.0% | 99.9% | 1,500 |

The second set is made from the data Nanori looks names up in, so it favours Nanori; do not read its 100% as a general figure. For splitting names of any kind, use namedivider-python. Nanori's split suits an app that already uses it: it has no dependencies, gives each part's reading, checks the split against furigana and says when it cannot decide. namedivider-python needs numpy, pandas, scipy and LightGBM, and fetches a model the first time.

2つめの組は Nanori が名前を調べるときに使うデータから作ったので、Nanori に有利です。この100%を一般的な正解率と考えないでください。いろいろな名前を分割するなら、namedivider-python を使ってください。Nanori の分割は、すでに Nanori を使うアプリに向いています。ほかのパッケージが不要で、名字と名の読みも返します。ふりがなと照らし合わせて確認し、判断できないときはそのことを知らせます。namedivider-python には numpy、pandas、scipy、LightGBM が必要で、初回にモデルをダウンロードします。

## Command line / コマンドライン

```sh
nanori --count 5 --seed demo --today 2026-12-07
nanori split 山田太郎
python -m nanori --format csv --count 100
```

## Data and licences / データとライセンス

The code is MIT. The names are from Wikidata (CC0), the kanji from Unihan (Unicode License v3). `nanori.jmnedict` uses JMnedict, the property of the [Electronic Dictionary Research and Development Group](https://www.edrdg.org/), under CC BY-SA 4.0 and the [Group's licence](https://www.edrdg.org/edrdg/licence.html); a page that shows its names must say so (`JMNEDICT_CREDIT`). Every licence text is in the package. No person in the output is real: family and given names are put together at random.

コードは MIT ライセンスです。名前は Wikidata（CC0）、漢字の情報は Unihan（Unicode License v3）から作っています。`nanori.jmnedict` が使う JMnedict は、[Electronic Dictionary Research and Development Group](https://www.edrdg.org/) が権利を持つ辞書で、CC BY-SA 4.0 と[同グループの利用条件](https://www.edrdg.org/edrdg/licence.html)に従って使っています。JMnedict の名前を載せるページには、JMnedict を使っていることを書いてください（`JMNEDICT_CREDIT`）。ライセンスの全文はパッケージに入っています。出力される人物は実在しません。名字と下の名前は無作為に組み合わせています。
