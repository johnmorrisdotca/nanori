// The demo page: a generator with its choices in rows of buttons, a lookup of every way to write a name, a converter, and hard names for
// testing forms. The choices are kept in the address, so a link brings back the same names.
import "@johnmorrisdotca/kazoku-ui/menu/define";
import "@johnmorrisdotca/kazoku-ui/language-picker/define";
import "@johnmorrisdotca/kazoku-ui/theme-switch/define";
import "@johnmorrisdotca/kazoku-ui/page-frame/define";
import { startEmbedPanel } from "./panel.ts";
import { capitalize, checkReading, edgeCases, family, givenNames, people, readingsOf, ruby, splitName, surnames, toCSV, toHalfWidthKatakana, toHiragana, toJSON, toKatakana, toRomaji, waysToWrite, fromRomaji, isKana } from "../src/full.ts";
import type { Era, GenderOption, GivenName, NamePart, Person, Rarity } from "../src/types.ts";
import { WORDS, type Lang } from "../scripts/words.ts";

const lang: Lang = document.documentElement.lang === "ja" ? "ja" : "en";
const say = WORDS[lang];
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const params = new URLSearchParams(location.search);
const state: Record<string, string> = {
  tab: params.get("tab") ?? "generate",
  kind: params.get("kind") ?? "people",
  gender: params.get("gender") ?? "any",
  era: params.get("era") ?? "any",
  rarity: params.get("rarity") ?? "common",
  count: params.get("count") ?? "12",
  seed: params.get("seed") ?? Math.random().toString(36).slice(2, 8),
};
const keep = () => {
  const q = new URLSearchParams(state);
  history.replaceState(null, "", `${location.pathname}?${q}`);
};
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> & { dataset?: Record<string, string> } = {}, ...children: Array<Node | string>) => {
  const node = document.createElement(tag);
  const { dataset, ...rest } = props;
  Object.assign(node, rest);
  if (dataset) Object.assign(node.dataset, dataset);
  node.append(...children);
  return node;
};

function seg(id: string, key: string, items: Array<[string, string]>) {
  const host = $(id);
  const draw = () => host.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.value === state[key])));
  host.replaceChildren(...items.map(([value, label]) => {
    const b = el("button", { type: "button", textContent: label, dataset: { value } });
    b.addEventListener("click", () => {
      state[key] = value;
      draw();
      generate();
    });
    return b;
  }));
  draw();
}

// ----- generate -----
let shown: Person[] = [];
const genderWord = (g: string) => (g === "female" ? say.female : g === "male" ? say.male : say.unisex);
const meanings = (n: NamePart) => n.parts.filter((p) => p.meaning).map((p) => `${p.char} ${p.meaning.split(/[,;]/)[0]}`).join(" · ");
const nameHtml = (n: NamePart | Pick<Person, "family" | "given">) => {
  const span = el("span", { className: "kanji", lang: "ja" });
  span.innerHTML = ruby(n);
  return span;
};
async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    $("copied").textContent = say.copied;
    setTimeout(() => ($("copied").textContent = ""), 1500);
  } catch {
    /* the browser refused; nothing to do */
  }
}
function personCard(p: Person, role?: string): HTMLElement {
  const line = `${p.name.kanji} (${p.name.katakana}) ${p.name.romaji}`;
  const button = el("button", { type: "button", className: "fam-button copy", textContent: say.copy });
  button.addEventListener("click", () => void copy(line));
  return el(
    "article",
    { className: "card", dataset: { testid: "card" } },
    nameHtml(p),
    el("span", { className: "romaji" }, p.name.romaji),
    el("span", { className: "kana", lang: "ja" }, p.name.katakana),
    el("span", { className: "facts" }, `${role ? `${role} · ` : ""}${genderWord(p.gender)} · ${say.born.replace("{year}", String(p.birthYear))} · ${say.age.replace("{age}", String(p.age))}`),
    el("span", { className: "meaning" }, meanings(p.family) + (meanings(p.given) ? ` / ${meanings(p.given)}` : "")),
    button,
  );
}
function nameCard(n: NamePart | GivenName): HTMLElement {
  const button = el("button", { type: "button", className: "fam-button copy", textContent: say.copy });
  button.addEventListener("click", () => void copy(`${n.kanji} (${n.katakana}) ${n.romaji}`));
  return el(
    "article",
    { className: "card", dataset: { testid: "card" } },
    nameHtml(n),
    el("span", { className: "romaji" }, n.romaji),
    el("span", { className: "kana", lang: "ja" }, n.katakana),
    el("span", { className: "facts" }, `${"gender" in n ? `${genderWord(n.gender)} · ` : ""}${n.count.toLocaleString(lang)} ${say.people}`),
    el("span", { className: "meaning" }, meanings(n)),
    button,
  );
}
function generate() {
  keep();
  const count = Number(state.count);
  const options = {
    seed: state.seed,
    gender: state.gender as GenderOption,
    rarity: state.rarity as Rarity,
    ...(state.era === "any" ? {} : { era: state.era as Era }),
  };
  const out = $("results");
  try {
    if (state.kind === "family") {
      shown = [];
      out.replaceChildren(...surnames({ ...options, count }).map(nameCard));
    } else if (state.kind === "given") {
      shown = [];
      out.replaceChildren(...givenNames({ ...options, count }).map(nameCard));
    } else if (state.kind === "household") {
      const f = family({ ...options, gender: state.gender === "any" ? "any" : (state.gender as GenderOption), children: Math.max(1, Math.min(6, Math.round(count / 6))) });
      shown = [...f.parents, ...f.children];
      out.replaceChildren(...f.parents.map((p) => personCard(p, say.parent)), ...f.children.map((p) => personCard(p, say.child)));
    } else {
      shown = people({ ...options, count });
      out.replaceChildren(...shown.map((p) => personCard(p)));
    }
  } catch (error) {
    shown = [];
    out.replaceChildren(el("p", { className: "note" }, error instanceof Error ? error.message : String(error)));
  }
  $("csv").toggleAttribute("disabled", shown.length === 0);
  $("json").toggleAttribute("disabled", shown.length === 0);
}
function download(name: string, type: string, text: string) {
  const a = el("a", { href: URL.createObjectURL(new Blob([text], { type })), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ----- ways to write, readings -----
function spellings(host: HTMLElement, list: ReturnType<typeof waysToWrite>) {
  host.replaceChildren(...(list.length ? list.slice(0, 60).map((s) => el("article", { className: "card small" }, el("span", { className: "kanji", lang: "ja" }, s.kanji), el("span", { className: "romaji" }, `${s.romaji} · ${s.hiragana}`), el("span", { className: "facts" }, `${s.kind === "family" ? say.family : `${say.given}, ${genderWord(s.gender ?? "unisex")}`} · ${s.count.toLocaleString(lang)} ${say.people}`))) : [el("p", { className: "note" }, say.waysNone)]));
}

// ----- convert -----
function pairs(host: HTMLElement, rows: Array<[string, string]>) {
  host.replaceChildren(...rows.flatMap(([k, v]) => [el("dt", {}, k), el("dd", { lang: /[ぁ-ヿ一-鿿]/.test(v) ? "ja" : "en" }, v)]));
}
function convert() {
  const text = ($("convert") as HTMLInputElement).value.trim();
  if (!text) return pairs($("convert-out"), []);
  const kana = isKana(text.replace(/\s/g, "")) ? toHiragana(text) : (text.split(/\s+/).map((w) => fromRomaji(w) ?? w).join(" "));
  const words = kana.split(/\s+/);
  pairs($("convert-out"), [
    [say.hiragana, kana],
    [say.katakana, toKatakana(kana)],
    [say.halfWidth, toHalfWidthKatakana(kana)],
    [say.hepburn, words.map((w) => capitalize(toRomaji(w))).join(" ")],
    [say.ascii, words.map((w) => capitalize(toRomaji(w, "ascii"))).join(" ")],
    [say.passport, words.map((w) => toRomaji(w, "passport")).join(" ")],
  ]);
}
function split() {
  const text = ($("split") as HTMLInputElement).value.trim();
  const s = text ? splitName(text) : null;
  pairs($("split-out"), s ? [[say.family, `${s.family}${s.familyReading ? ` (${s.familyReading})` : ""}`], [say.given, `${s.given}${s.givenReading ? ` (${s.givenReading})` : ""}`], [say.confidence, `${Math.round(s.confidence * 100)}%`]] : []);
}
function check() {
  const name = ($("check-name") as HTMLInputElement).value.trim();
  const kana = ($("check-kana") as HTMLInputElement).value.trim();
  const out = $("check-out");
  if (!name || !kana) return void (out.textContent = "");
  const r = checkReading(name, kana);
  out.textContent = `${say[r.verdict]}${r.parts ? ` (${r.parts.map((p) => `${p.char} ${p.reading}`).join(" · ")})` : ""}`;
  out.dataset.verdict = r.verdict;
}

// ----- tabs and start -----
let embedStarted = false;
function showTab(tab: string) {
  state.tab = tab;
  document.querySelectorAll<HTMLButtonElement>("#tabs button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === tab)));
  document.querySelectorAll<HTMLElement>(".panel").forEach((p) => (p.hidden = p.dataset.panel !== tab));
  keep();
  if (tab === "embed" && !embedStarted) {
    embedStarted = true;
    startEmbedPanel();
  }
  if (tab === "hard" && !$("hard-out").childElementCount) $("hard-out").replaceChildren(...edgeCases().map((c) => { const card = nameCard(c.name); card.prepend(el("span", { className: "case" }, c.case)); return card; }));
}
document.querySelectorAll<HTMLButtonElement>("#tabs button").forEach((b) => b.addEventListener("click", () => showTab(b.dataset.tab!)));
seg("seg-kind", "kind", [["people", say.kindPeople], ["household", say.kindHousehold], ["family", say.kindFamily], ["given", say.kindGiven]]);
seg("seg-gender", "gender", [["any", say.genderAny], ["female", say.genderFemale], ["male", say.genderMale], ["unisex", say.genderUnisex]]);
seg("seg-era", "era", [["any", say.eraAny], ["meiji", say.eraMeiji], ["taisho", say.eraTaisho], ["showa", say.eraShowa], ["heisei", say.eraHeisei], ["reiwa", say.eraReiwa]]);
seg("seg-rarity", "rarity", [["common", say.rarityCommon], ["mixed", say.rarityMixed], ["rare", say.rarityRare]]);
seg("seg-count", "count", [["6", "6"], ["12", "12"], ["24", "24"], ["48", "48"]]);
const seed = $("seed") as HTMLInputElement;
seed.value = state.seed;
seed.addEventListener("input", () => {
  state.seed = seed.value;
  generate();
});
$("again").addEventListener("click", () => {
  state.seed = Math.random().toString(36).slice(2, 8);
  seed.value = state.seed;
  generate();
});
$("copy-all").addEventListener("click", () => void copy(shown.length ? shown.map((p) => `${p.name.kanji}\t${p.name.katakana}\t${p.name.romaji}`).join("\n") : [...$("results").querySelectorAll(".romaji")].map((r) => r.textContent).join("\n")));
$("csv").addEventListener("click", () => download(`nanori-${state.seed}.csv`, "text/csv;charset=utf-8", `\ufeff${toCSV(shown)}`));
$("json").addEventListener("click", () => download(`nanori-${state.seed}.json`, "application/json", toJSON(shown)));
$("ways").addEventListener("input", () => {
  const v = ($("ways") as HTMLInputElement).value.trim();
  spellings($("ways-out"), v ? waysToWrite(v) : []);
});
$("readings").addEventListener("input", () => {
  const v = ($("readings") as HTMLInputElement).value.trim();
  spellings($("readings-out"), v ? readingsOf(v) : []);
});
$("convert").addEventListener("input", convert);
$("split").addEventListener("input", split);
$("check-name").addEventListener("input", check);
$("check-kana").addEventListener("input", check);
generate();
showTab(state.tab);
