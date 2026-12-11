// How each name's reading is shared out among its kanji, checked against splits a Japanese dictionary or a teacher would give.
// "/" marks a name read as a whole (jukujikun and other irregular readings): it must carry no per-kanji split at all.
import assert from "node:assert/strict";
import { test } from "vitest";
import givenCore from "../src/data/given-core.ts";
import givenMore from "../src/data/given-more.ts";
import surnamesCore from "../src/data/surnames-core.ts";
import surnamesMore from "../src/data/surnames-more.ts";

const lines = (text: string) => text.split("\n").filter(Boolean).map((l) => l.split("|"));
const surnames = [...lines(surnamesCore), ...lines(surnamesMore)];
const given = [...lines(givenCore), ...lines(givenMore)];

const FAMILY = `
佐藤 さ.とう   鈴木 すず.き   高橋 たか.はし   田中 た.なか   渡辺 わた.なべ   小林 こ.ばやし   佐々木 さ.さ.き   井上 い.のうえ
斎藤 さい.とう   清水 し.みず   山崎 やま.ざき   中村 なか.むら   菊池 きく.ち   近藤 こん.どう   藤原 ふじ.わら   後藤 ご.とう
大和田 おお.わ.だ   小野寺 お.の.でら   宇佐美 う.さ.み   小田切 お.だ.ぎり   三浦 み.うら   千葉 ち.ば   新井 あら.い   今井 いま.い
落合 おち.あい   有栖 あり.す   冨塚 とみ.づか   大塚 おお.つか   上野 うえ.の   石井 いし.い   金子 かね.こ   武田 たけ.だ
水野 みず.の   阿部 あ.べ   池田 いけ.だ   河合 かわ.い   百瀬 もも.せ   一ノ瀬 いち.の.せ   長田 おさ.だ   日向 ひ.なた
長谷川 /はせがわ   服部 /はっとり   東海林 /しょうじ   小鳥遊 /たかなし   日下部 /くさかべ   五十嵐 /いがらし   伊達 /だて   飛鳥 /あすか
`;
const GIVEN = `
太郎 た.ろう   翔太 しょう.た   大翔 ひろ.と   陽翔 はる.と   結衣 ゆ.い   美咲 み.さき   陽菜 ひ.な   健太 けん.た
和也 かず.や   直樹 なお.き   拓也 たく.や   大輔 だい.すけ   雄一 ゆう.いち   一郎 いち.ろう   次郎 じ.ろう   貞雄 さだ.お
芽衣 め.い   花子 はな.こ   幸子 さち.こ   恵子 けい.こ   裕子 ゆう.こ   真由美 ま.ゆ.み   由美子 ゆ.み.こ   一二三 ひ.ふ.み
千尋 ち.ひろ   優斗 ゆう.と   颯太 そう.た   琴音 こと.ね   勇気 ゆう.き   早苗 さ.なえ   秀樹 ひで.き   智子 とも.こ
晴美 はる.み   慎之介 しん.の.すけ   龍之介 りゅう.の.すけ   伸也 しん.や   美香 み.か   香織 か.おり   和子 かず.こ   正雄 まさ.お
達也 たつ.や   浩二 こう.じ   博之 ひろ.ゆき   七海 なな.み   美月 み.づき   桃華 もも.か   海斗 かい.と   光太郎 こう.た.ろう
久美子 く.み.こ   有紀 ゆ.き   歩夢 あゆ.む   京子 きょう.こ   三郎 さぶ.ろう   太三郎 た.さぶ.ろう   初子 はつ.こ   敦子 あつ.こ
敏夫 とし.お   彩香 さや.か
明日香 /あすか   大和 /やまと   五月 /さつき   弥生 /やよい   蔵人 /くろうど   今日子 /きょうこ   小百合 /さゆり   百合 /ゆり
日向 /ひゅうが
`;

const cases = (text: string) => text.trim().split(/\s+/).reduce<Array<[string, string]>>((out, word, i, all) => {
  if (i % 2 === 0) out.push([word, all[i + 1]!]);
  return out;
}, []);

for (const [label, rows, list] of [["family", surnames, FAMILY], ["given", given, GIVEN]] as const) {
  test(`${label} names split as a reader would split them`, () => {
    const wrong: string[] = [];
    for (const [kanji, want] of cases(list)) {
      const whole = want.startsWith("/");
      const kana = want.replace(/[./]/g, "");
      const row = rows.find(([k, r]) => k === kanji && r!.replace(/\./g, "") === kana);
      if (!row) wrong.push(`${kanji} ${kana}: not in the data`);
      else if (whole ? row[1]!.includes(".") : row[1] !== want) wrong.push(`${kanji}: ${row[1]} (want ${whole ? `${kana} as a whole` : want})`);
    }
    assert.deepEqual(wrong, []);
  });
}

test("no kanji's piece starts with a small kana, ん or ー, or ends inside a syllable", () => {
  for (const [kanji, reading] of [...surnames, ...given]) {
    if (!reading!.includes(".")) continue;
    const chars = [...kanji!];
    reading!.split(".").forEach((piece, i) => {
      if (/\p{Script=Han}/u.test(chars[i]!)) assert.doesNotMatch(piece, /^[ぁぃぅぇぉゃゅょゎっんー]|[ゃゅょ]$/u, `${kanji} ${reading}`);
    });
  }
});
