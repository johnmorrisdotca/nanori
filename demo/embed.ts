// The embed page: a page made to sit in an <iframe>. What it draws is in its address, and nothing else is on it.
//   embed.html?count=5&era=showa&gender=female&seed=x&lang=ja
//   &kind=people|family|given  &rarity=common|mixed|rare  &theme=dark|light
import "@johnmorrisdotca/kazoku-ui/page-frame/define";
import { givenNames, people, ruby, surnames } from "../src/index.ts";
import type { Era, GenderOption, GivenName, NamePart, Person, Rarity } from "../src/types.ts";
import { WORDS } from "../scripts/words.ts";

const query = new URLSearchParams(location.search);
const pick = <T extends string>(key: string, allowed: readonly T[]): T | undefined => allowed.find((one) => one === query.get(key));
const lang = query.get("lang") === "ja" ? "ja" : "en";
const theme = pick("theme", ["dark", "light"]);
if (theme) document.documentElement.dataset.theme = theme;
document.documentElement.lang = lang;
const say = WORDS[lang];
document.title = say.embedTitle;

const kind = pick("kind", ["people", "family", "given"]) ?? "people";
const era = pick<Era>("era", ["meiji", "taisho", "showa", "heisei", "reiwa"]);
const gender = pick<GenderOption>("gender", ["female", "male", "unisex"]);
const rarity = pick<Rarity>("rarity", ["common", "mixed", "rare"]);
const count = Math.min(Math.max(Number.parseInt(query.get("count") ?? "", 10) || 5, 1), 24);
const seed = query.get("seed") ?? Math.random().toString(36).slice(2, 8);
const options = { count, seed, ...(era ? { era } : {}), ...(gender ? { gender } : {}), ...(rarity ? { rarity } : {}) };

const element = (tag: string, className: string, text?: string, language?: string): HTMLElement => {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  if (language) node.lang = language;
  return node;
};
const genderWord = (g: string) => (g === "female" ? say.female : g === "male" ? say.male : say.unisex);
function card(name: NamePart | GivenName | Person): HTMLElement {
  const written = "family" in name ? name.name : name;
  const kanji = element("span", "kanji", undefined, "ja");
  kanji.innerHTML = ruby(name);
  const article = element("article", "card");
  article.dataset["testid"] = "card";
  article.append(kanji, element("span", "romaji", written.romaji), element("span", "kana", written.katakana, "ja"));
  if ("birthYear" in name) article.append(element("span", "facts", `${genderWord(name.gender)} · ${say.born.replace("{year}", String(name.birthYear))} · ${say.age.replace("{age}", String(name.age))}`));
  return article;
}

const root = document.getElementById("embed")!;
try {
  const cards = kind === "family" ? surnames(options).map(card) : kind === "given" ? givenNames(options).map(card) : people(options).map(card);
  root.replaceChildren(...cards);
} catch (error) {
  root.replaceChildren(element("p", "note", error instanceof Error ? error.message : String(error)));
}
