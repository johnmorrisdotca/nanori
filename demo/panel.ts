// "Put it in your page": the family's <kazoku-embed-panel>, filled with what a page needs to show names. The reader chooses which names; the panel writes the code for
// each way a page is made and shows the embed page's own picture beside it. The code is written by embed-code.ts.
import "@johnmorrisdotca/kazoku-ui/embed-panel/define";
import type { EmbedPanelElement } from "@johnmorrisdotca/kazoku-ui/embed-panel/element";
import { COUNTS, embedCode, ERAS, frameCode, frameQuery, GENDERS, KINDS, SITE, type Choice } from "./embed-code.ts";
import { WORDS } from "../scripts/words.ts";

declare const __VERSION__: string;

export function startEmbedPanel(): void {
  const panel = document.getElementById("embed-panel") as EmbedPanelElement | null;
  if (panel === null) return;
  const choice: Choice = { kind: "people", count: 5, era: "any", gender: "any", seed: "demo" };
  const ja = () => document.documentElement.lang === "ja";
  const say = () => WORDS[ja() ? "ja" : "en"];
  const up = () => (ja() ? "../" : "");
  const forced = () => {
    const theme = document.documentElement.dataset["theme"];
    return theme === "dark" || theme === "light" ? theme : undefined;
  };
  const $ = (id: string) => document.getElementById(id) as HTMLElement;
  const buttons = (id: string, items: ReadonlyArray<readonly [string, string]>, chosen: string, on: (value: string) => void) => {
    $(id).replaceChildren(
      ...items.map(([value, label]) => {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset["value"] = value;
        button.textContent = label;
        button.setAttribute("aria-pressed", String(value === chosen));
        button.addEventListener("click", () => on(value));
        return button;
      }),
    );
  };
  const frame = (width: number, preview: boolean) => {
    const language = ja() ? "ja" : "en";
    return frameCode(frameQuery(choice, language, preview ? forced() : undefined), language, width, preview ? up() : SITE);
  };
  const drawChoices = () => {
    const w = say();
    const word = (key: string) => (w as Record<string, string>)[key] ?? key;
    $("embed-kind-label").textContent = w.kind;
    $("embed-count-label").textContent = w.count;
    $("embed-era-label").textContent = w.era;
    $("embed-gender-label").textContent = w.gender;
    $("embed-seed-label").textContent = w.seed;
    const names = { people: w.kindPeople, family: w.kindFamily, given: w.kindGiven };
    buttons("embed-kind", KINDS.map((one) => [one, names[one]]), choice.kind, (value) => {
      choice.kind = value as Choice["kind"];
      changed();
    });
    buttons("embed-count", COUNTS.map((one) => [String(one), String(one)]), String(choice.count), (value) => {
      choice.count = Number(value);
      changed();
    });
    buttons("embed-era", ERAS.map((one) => [one, word(`era${one === "any" ? "Any" : one[0]!.toUpperCase() + one.slice(1)}`)]), choice.era, (value) => {
      choice.era = value as Choice["era"];
      changed();
    });
    buttons("embed-gender", GENDERS.map((one) => [one, word(`gender${one[0]!.toUpperCase()}${one.slice(1)}`)]), choice.gender, (value) => {
      choice.gender = value as Choice["gender"];
      changed();
    });
    for (const row of document.querySelectorAll<HTMLElement>("[data-embed-person]")) row.hidden = choice.kind === "family";
  };
  function links() {
    panel!.openHref = `${up()}embed.html?${frameQuery(choice, ja() ? "ja" : "en", forced())}`;
    panel!.docsHref = ja() ? "../docs/ja/index.html" : "docs/index.html";
  }
  function changed() {
    drawChoices();
    links();
    panel!.update();
  }

  panel.kinds = ["html", "module", "react", "vue", "angular", "svelte", "iframe"];
  panel.generate = ({ kind, size, preview }) => (kind === "iframe" ? frame(size, preview) : (embedCode(kind, choice, __VERSION__) ?? ""));
  panel.preview = ({ size }) => {
    const holder = document.createElement("div");
    holder.innerHTML = frame(size, true);
    return holder.querySelector("iframe") ?? undefined;
  };
  panel.credits = () => say().embedCredit;
  const seed = $("embed-seed") as HTMLInputElement;
  seed.value = choice.seed;
  seed.addEventListener("input", () => {
    choice.seed = seed.value.trim() === "" ? "demo" : seed.value.trim();
    links();
    panel.update();
  });
  new MutationObserver(changed).observe(document.documentElement, { attributes: true, attributeFilter: ["lang", "data-theme"] });
  changed();
}
