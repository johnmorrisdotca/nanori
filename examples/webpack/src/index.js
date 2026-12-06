import { people } from "@johnmorrisdotca/nanori";

const list = document.createElement("ul");
list.id = "people";
list.lang = "ja";
for (const one of people({ count: 5, seed: "demo", today: "2026-12-07" })) {
  const item = document.createElement("li");
  item.textContent = `${one.name.kanji} ${one.name.romaji}`;
  list.append(item);
}
document.body.append(list);
