/**
 * Spellings taken as one only to keep a famous person's name from being drawn: scripts/build-data.mjs hashes the names through this and the
 * generator looks them up through it. It is wider than the sourced pairs `sameName` compares by, since keeping one name too many out costs
 * nothing. Each group is written as its first character; 々 counts as the character before it (佐々木 and 佐佐木).
 */
const GROUPS = [
  "辺邉邊", "島嶌嶋", "吉𠮷", "村邨", "竜龍", "滝瀧", "桑桒", "館舘", "騨驒", "斎斉", "野埜", "遥遙", "柳栁", "慎愼", "将將", "児兒", "涼凉", "関關",
  "淵渕渊", "峰峯", "岳嶽", "橋槗", "衛衞", "暁曉", "礼禮", "譲讓", "園薗", "弥彌", "来來", "柏栢", "渋澁", "巌巖", "蛍螢", "楽樂", "凛凜", "恒恆",
  "芸藝", "萌萠", "桧檜", "気氣", "穣穰", "緒緖", "耀燿", "映暎", "一弌", "県縣", "土圡",
];
const FIRST = new Map(GROUPS.flatMap((group) => [...group].slice(1).map((other) => [other, [...group][0]!] as const)));

/** A written key (see writtenKey) as the famous names are compared. */
export const famousKey = (written: string): string => [...written].map((ch) => FIRST.get(ch) ?? ch).join("").replace(/(.)々/gu, "$1$1");
