# Provenance

Where every piece of data comes from, what was taken, and what was looked at and left alone. The raw downloads are never in the repository: `pnpm sources` (`scripts/fetch-sources.mjs`) saves them to a folder outside it (`NANORI_SOURCES`), and `pnpm data` (`scripts/build-data.mjs`) turns them into `src/data/`. The SHA-256 of each raw file is in `data/stats.json`.

## Used

| Source | Address | Licence | Read | What was taken |
|---|---|---|---|---|
| Wikidata query service | https://query.wikidata.org/sparql | CC0 1.0 | 2026-12-06 | For every human with Japanese citizenship (P27 = Q17), a name in kana (P1814) and a birth date (P569) from 1868 on: the Japanese label, the kana, sex (P21), birth date, place of birth (P19), and the family name's item (P734) with its kana and native label. Places of birth mapped to prefectures (P131 up to a prefecture, Q50337) and the prefectures' ISO codes (P300). People whose occupation (P106) is sumo wrestler, rakugo performer, kabuki actor, professional wrestler, haiku poet, shamisen player, nihon-buyō dancer or jōruri chanter are listed so their stage names are left out. Painters, nihonga painters, ukiyo-e artists, calligraphers and potters are listed too: the given names of those born before 1912, mostly art names (号 gō), are not counted. The list of these read on 2026-12-06 stops short (2,684 of 3,256 people) and is used as it is until the next larger version, because the whole list changes most of what a seed gives. |
| Wikidata query service | https://query.wikidata.org/sparql | CC0 1.0 | 2026-12-06 | Which of the people are alive (no date of death, born in the last 110 years) and on how many Wikimedia sites each has an article: the full names of the famous ones are stored as hashes, so that generation can avoid them. |
| Wikidata query service | https://query.wikidata.org/sparql | CC0 1.0 | 2026-12-07 | For the same people, any birth name (P1477) and pseudonym (P742): used only to leave pen and stage names out. For every item that is a male, female or unisex given name (Q12308941, Q11879590, Q3409032) with a kana reading (P1814): its Japanese label, reading and kind (4,662 rows), giving whom a name is for. |
| Unihan | https://www.unicode.org/Public/UCD/latest/ucd/Unihan.zip | Unicode License v3 | 2026-12-06 | kDefinition, kJapanese, kTotalStrokes, kJoyoKanji, kJinmeiyoKanji, kJapaneseNewVariant, kJapaneseOldVariant, kSemanticVariant, kZVariant |
| JMnedict | http://ftp.edrdg.org/pub/Nihongo/JMnedict.xml.gz | CC BY-SA 4.0 and the EDRDG's conditions | 2026-12-07 (file created 2026-12-06) | For entries typed surname, masc, fem or given: written forms, readings and the type. Only in `/jmnedict`. |

How a person becomes data: the kana is split at its space into family and given reading; the label is split by the family name's own item when it has one, by a space when it has one, and otherwise where an already known family or given name with that reading fits. A name is kept when at least two people carry it. A family name ending in 亭, or in 家 read …や (rakugo houses such as 林家 はやしや), is left out.

The old and new kanji forms (異体字) come from a short list of the pairs common in names (髙 高, 﨑 崎, 澤 沢, 邊 辺…), each kept only when Unihan links the two; pairs Unihan does not link (邉 辺, 嶌 島, 桒 桑, 驒 騨) are left out until a source links them. (嶋 島, 冨 富 and 槇 槙 are linked by kJinmeiyoKanji.) Only the check that keeps famous names out reads a wider list, `src/famous-variants.ts`.

## Looked at, not used

| Source | Why not |
|---|---|
| Meiji Yasuda Life, 名前ランキング (name rankings), https://www.meijiyasuda.co.jp/enjoy/ranking/ | Top-10 names for every birth year from 1912 and top-100 with readings from 2004, which would make the eras much better. Its terms (https://www.meijiyasuda.co.jp/attention/, read 2026-12-06) say 「サイトからのいかなる情報に関しても、無断で、全部あるいは一部の複製、転用、修正、書き換え、分解、送信、商業上の利用をすることは認めていません。」 ("No information from the site may be copied, repurposed, modified, rewritten, taken apart, transmitted or used commercially, in whole or in part, without permission.") Needs written permission. |
| Benesse たまひよ (Tamahiyo) name rankings, https://st.benesse.ne.jp/ninshin/name/ | Rankings with readings from 2005 to 2026. Its terms (https://st.benesse.ne.jp/kiyaku/, article 6) forbid 「掲載情報の無断転載」 ("reproducing published information without permission"). Needs permission. |
| KANJIDIC2 (EDRDG) | Has name readings (nanori) for each kanji, but is CC BY-SA 4.0, which would make the main data share-alike. The readings names give each kanji are counted from the Wikidata names instead. |
| Surname ranking sites (名字由来net and others) | Proprietary databases; counts come from Wikidata instead. |
| `nihon-name-generator`'s data, gimei's data, faker's ja locale | Other packages' lists; compared against, never copied. |
| Wikipedia and its lists of common names | CC BY-SA; not needed. |
| Recent given names, searched 2026-12-07 | No source free to reuse was found. Baby Calendar (ベビーカレンダー) rankings: commercial, copying not allowed. Ogihara (2020), "Baby names in Japan, 2004-2018", BMC Research Notes, data on OSF (https://doi.org/10.17605/OSF.IO/2WURJ): no licence on the data, and taken from Meiji Yasuda's rankings. bond-lab/namae-bc (Zenodo): code MIT, but its name data stays its originators' and is "not for commercial redistribution". Funabashi City's yearly top names: all rights reserved (https://www.city.funabashi.lg.jp/other/0002/p011401.html). e-Stat and the vital statistics (人口動態統計 jinkō dōtai tōkei): births by number, no names. Municipal open-data portals searched (Yokohama, Tokyo, Osaka, Himeji): births by area, no names. |
