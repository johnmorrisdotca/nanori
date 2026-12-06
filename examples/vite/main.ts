import { people } from "@johnmorrisdotca/nanori";

const items = people({ count: 5, seed: "demo", today: "2026-12-07" }).map((one) =>
  Object.assign(document.createElement("li"), { textContent: `${one.name.kanji} ${one.name.romaji}` }),
);
document.querySelector("#people")!.replaceChildren(...items);
