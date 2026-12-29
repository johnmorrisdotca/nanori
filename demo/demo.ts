// The demo page: a generator with its choices in rows of buttons, a lookup of every way to write a name, a converter, and hard names for
// testing forms. The choices are kept in the address, so a link brings back the same names. Names a reader keeps are kept in this browser.
import "@johnmorrisdotca/kazoku-ui/menu/define";
import "@johnmorrisdotca/kazoku-ui/language-picker/define";
import "@johnmorrisdotca/kazoku-ui/theme-switch/define";
import "@johnmorrisdotca/kazoku-ui/page-frame/define";
import { ruby as renderRuby } from "@johnmorrisdotca/kazoku-ui/ruby";
import { startEmbedPanel } from "./panel.ts";
import { capitalize, checkReading, edgeCases, family, givenNames, normalizeKana, normalizeWidth, people, readingsOf, ruby, splitName, surnames, toCSV, toHalfWidthKatakana, toHiragana, toJSON, toKatakana, toRomaji, waysToWrite, fromRomaji, isKana } from "../src/full.ts";
import type { Era, GenderOption, GivenName, NamePart, Person, Rarity } from "../src/types.ts";
import { WORDS, type Lang } from "../scripts/words.ts";
import { crestAddress, crestSvg, crestsFor, type CrestTable } from "./crests.ts";

declare const __CRESTS__: CrestTable;

const lang: Lang = document.documentElement.lang === "ja" ? "ja" : "en";
const say = WORDS[lang];
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const params = new URLSearchParams(location.search);
function stored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
const state: Record<string, string> = {
  tab: params.get("tab") ?? "generate",
  kind: params.get("kind") ?? "people",
  gender: params.get("gender") ?? "any",
  era: params.get("era") ?? "any",
  rarity: params.get("rarity") ?? "common",
  count: params.get("count") ?? "12",
  seed: params.get("seed") ?? Math.random().toString(36).slice(2, 8),
  format: params.get("format") ?? stored("nanori.demo.format") ?? "both",
};
if (!["kanji", "romaji", "both"].includes(state.format)) state.format = "both";
const keep = () => {
  const q = new URLSearchParams(state);
  history.replaceState(null, "", `${location.pathname}?${q}${location.hash}`);
};
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> & { dataset?: Record<string, string> } = {}, ...children: Array<Node | string>) => {
  const node = document.createElement(tag);
  const { dataset, ...rest } = props;
  Object.assign(node, rest);
  if (dataset) Object.assign(node.dataset, dataset);
  node.append(...children);
  return node;
};

const segDraws = new Map<string, Array<() => void>>();
function seg(id: string, key: string, items: Array<[string, string]>, changed: () => void = generate) {
  const host = $(id);
  const draw = () => {
    for (const b of host.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.dataset.value === state[key]));
  };
  segDraws.set(key, [...(segDraws.get(key) ?? []), draw]);
  host.replaceChildren(...items.map(([value, label]) => {
    const b = el("button", { type: "button", textContent: label, dataset: { value } });
    b.addEventListener("click", () => {
      state[key] = value;
      for (const draw of segDraws.get(key) ?? []) draw();
      changed();
    });
    return b;
  }));
  draw();
}

// ----- generate -----
type Role = "parent" | "child";
type Entry = { type: "person"; data: Person; role?: Role } | { type: "family" | "given"; data: NamePart | GivenName };
const keyOf = (e: Entry) => (e.type === "person" ? `person:${e.data.name.kanji}:${e.data.name.katakana}:${e.data.birthDate}` : `${e.type}:${e.data.kanji}:${e.data.katakana}`);
const written = (e: Entry) => (e.type === "person" ? e.data.name : e.data);
const surnameOf = (e: Entry): NamePart | null => (e.type === "person" ? e.data.family : e.type === "family" ? e.data : null);
const partEntry = (n: NamePart | GivenName): Entry => ({ type: n.kind, data: n });
/** One name on one line, in the format the reader chose: Copy all and the TXT file both use it. */
const lineOf = (e: Entry) => {
  const w = written(e);
  return state.format === "kanji" ? w.kanji : state.format === "romaji" ? w.romaji : `${w.kanji} (${w.romaji})`;
};

const KEPT = "nanori.demo.kept";
const validKept = (e: Entry | null): e is Entry => (e?.type === "person" ? typeof e.data?.name?.kanji === "string" && e.data.family !== undefined && e.data.given !== undefined : (e?.type === "family" || e?.type === "given") && typeof e.data?.kanji === "string");
let kept: Entry[] = [];
try {
  const saved: unknown = JSON.parse(localStorage.getItem(KEPT) ?? "[]");
  kept = Array.isArray(saved) ? (saved as Array<Entry | null>).filter(validKept) : [];
} catch {
  /* nothing saved, or the browser will not say */
}
const isKept = (e: Entry) => kept.some((k) => keyOf(k) === keyOf(e));
function toggleKept(e: Entry) {
  kept = isKept(e) ? kept.filter((k) => keyOf(k) !== keyOf(e)) : [...kept, e];
  try {
    localStorage.setItem(KEPT, JSON.stringify(kept));
  } catch {
    /* the browser refused; the names stay kept until the page closes */
  }
  document.querySelectorAll<HTMLElement>("[data-key]").forEach((card) => {
    const on = kept.some((k) => keyOf(k) === card.dataset.key);
    const button = card.querySelector<HTMLElement>(".keep")!;
    button.setAttribute("aria-pressed", String(on));
    button.textContent = on ? say.kept : say.keep;
  });
  drawKept();
}

let onScreen: Entry[] = [];
let onScreenKind = "";
const genderWord = (g: string) => (g === "female" ? say.female : g === "male" ? say.male : say.unisex);
const meanings = (n: NamePart) => n.parts.filter((p) => p.meaning).map((p) => `${p.char} ${p.meaning.split(/[,;]/)[0]}`).join(" · ");
const nameHtml = (n: NamePart | Pick<Person, "family" | "given">) => {
  const span = el("span", { className: "kanji", lang: "ja" });
  span.innerHTML = ruby(n);
  return span;
};
async function copy(text: string, note = "copied") {
  try {
    await navigator.clipboard.writeText(text);
    $(note).textContent = say.copied;
    setTimeout(() => ($(note).textContent = ""), 1500);
  } catch {
    /* the browser refused; nothing to do */
  }
}

// Hear it: the browser's own voice, only when it has a Japanese one. The kana is spoken, never the kanji, so the reading is the one shown.
let voice: SpeechSynthesisVoice | undefined;
function findVoice() {
  voice = speechSynthesis.getVoices().find((v) => v.lang.replace("_", "-").toLowerCase().startsWith("ja"));
  document.documentElement.toggleAttribute("data-ja-voice", voice !== undefined);
}
if ("speechSynthesis" in window) {
  findVoice();
  speechSynthesis.addEventListener("voiceschanged", findVoice);
}
function hear(e: Entry) {
  const utterance = new SpeechSynthesisUtterance(written(e).hiragana);
  utterance.lang = "ja-JP";
  if (voice) utterance.voice = voice;
  speechSynthesis.cancel();
  speechSynthesis.speak(utterance);
}
const SPEAKER = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>';

// The family crest: the first one a family name has, small, linking to its page; "+N" opens the others. The drawing is loaded from the CDN when the card is made.
function crestLink(id: string, name: string) {
  const link = el("a", { className: "crest", href: crestAddress(__CRESTS__, id), target: "_blank", rel: "noopener", title: say.crestOf.replace("{name}", name) });
  link.setAttribute("aria-label", link.title);
  void crestSvg(__CRESTS__, id).then((svg) => {
    if (svg === null) link.remove();
    else link.innerHTML = svg;
  });
  return link;
}
function crestsOf(e: Entry): HTMLElement | null {
  const s = surnameOf(e);
  const ids = s ? crestsFor(__CRESTS__, s.kanji, s.hiragana) : [];
  if (!s || !ids.length) return null;
  const box = el("span", { className: "crests", dataset: { testid: "crest" } }, crestLink(ids[0]!, s.kanji));
  if (ids.length > 1) {
    const more = el("button", { type: "button", className: "more", textContent: `+${ids.length - 1}`, title: say.moreCrests.replace("{n}", String(ids.length - 1)) });
    more.addEventListener("click", () => more.replaceWith(...ids.slice(1).map((id) => crestLink(id, s.kanji))));
    box.append(more);
  }
  return box;
}

function card(e: Entry): HTMLElement {
  const w = written(e);
  const copyButton = el("button", { type: "button", className: "fam-button copy", textContent: say.copy });
  copyButton.addEventListener("click", () => void copy(`${w.kanji} (${w.katakana}) ${w.romaji}`));
  const on = isKept(e);
  const keepButton = el("button", { type: "button", className: "fam-button keep", textContent: on ? say.kept : say.keep, title: say.keepTip, dataset: { testid: "keep" } });
  keepButton.setAttribute("aria-pressed", String(on));
  keepButton.addEventListener("click", () => toggleKept(e));
  const speakButton = el("button", { type: "button", className: "fam-button speak", title: say.hear, dataset: { testid: "speak" } });
  speakButton.innerHTML = SPEAKER;
  speakButton.setAttribute("aria-label", say.hear);
  speakButton.addEventListener("click", () => hear(e));
  const crests = crestsOf(e);
  const detail =
    e.type === "person"
      ? [`${e.role ? `${say[e.role]} · ` : ""}${genderWord(e.data.gender)} · ${say.born.replace("{year}", String(e.data.birthYear))} · ${say.age.replace("{age}", String(e.data.age))}`, meanings(e.data.family) + (meanings(e.data.given) ? ` / ${meanings(e.data.given)}` : "")]
      : [`${"gender" in e.data ? `${genderWord(e.data.gender)} · ` : ""}${e.data.count.toLocaleString(lang)} ${say.people}`, meanings(e.data)];
  return el(
    "article",
    { className: "card", dataset: { testid: "card", key: keyOf(e) } },
    nameHtml(e.data),
    el("span", { className: "romaji" }, w.romaji),
    el("span", { className: "kana", lang: "ja" }, w.katakana),
    el("span", { className: "facts" }, detail[0]!),
    el("span", { className: "meaning" }, detail[1]!),
    el("div", { className: "bar" }, copyButton, keepButton, speakButton, ...(crests ? [crests] : [])),
  );
}

function generate() {
  keep();
  // the address is anybody's to type: keep the count to a number the page can show
  const count = Math.min(Math.max(Math.trunc(Number(state.count)) || 12, 1), 500);
  const options = {
    seed: state.seed,
    gender: state.gender as GenderOption,
    rarity: state.rarity as Rarity,
    ...(state.era === "any" ? {} : { era: state.era as Era }),
  };
  const out = $("results");
  // Kept names on the screen stay; only the others are made again.
  const held = onScreenKind === state.kind ? onScreen.filter(isKept) : [];
  const heldKeys = new Set(held.map(keyOf));
  const room = Math.max(0, count - held.length);
  try {
    let fresh: Entry[];
    if (state.kind === "family") fresh = surnames({ ...options, count }).map(partEntry);
    else if (state.kind === "given") fresh = givenNames({ ...options, count }).map(partEntry);
    else if (state.kind === "household") {
      const f = family({ ...options, gender: state.gender === "any" ? "any" : (state.gender as GenderOption), children: Math.max(1, Math.min(6, Math.round(count / 6))) });
      fresh = [...f.parents.map((data): Entry => ({ type: "person", data, role: "parent" })), ...f.children.map((data): Entry => ({ type: "person", data, role: "child" }))];
    } else fresh = people({ ...options, count }).map((data): Entry => ({ type: "person", data }));
    fresh = fresh.filter((e) => !heldKeys.has(keyOf(e)));
    onScreen = [...held, ...(state.kind === "household" ? fresh : fresh.slice(0, room))];
    onScreenKind = state.kind;
    out.replaceChildren(...onScreen.map(card));
  } catch (error) {
    onScreen = [];
    onScreenKind = "";
    out.replaceChildren(el("p", { className: "note" }, error instanceof Error ? error.message : String(error)));
  }
  for (const id of ["copy-all", "txt", "csv", "json"]) $(id).toggleAttribute("disabled", onScreen.length === 0);
}
function download(name: string, type: string, text: string) {
  const a = el("a", { href: URL.createObjectURL(new Blob([text], { type })), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const rowsOf = (list: Entry[]) => list.map((e) => ({ type: e.type, kanji: written(e).kanji, hiragana: written(e).hiragana, katakana: written(e).katakana, romaji: written(e).romaji }));
const cell = (v: string) => (/[",\n]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v);
const peopleOf = (list: Entry[]) => list.flatMap((e) => (e.type === "person" ? [e.data] : []));
function asCSV(list: Entry[]) {
  if (peopleOf(list).length === list.length) return toCSV(peopleOf(list));
  const rows = rowsOf(list);
  return [Object.keys(rows[0]!).join(","), ...rows.map((r) => Object.values(r).map(cell).join(","))].join("\n");
}
const asJSON = (list: Entry[]) => (peopleOf(list).length === list.length ? toJSON(peopleOf(list)) : JSON.stringify(rowsOf(list), null, 2));
/** Copy all, TXT, CSV and JSON for one list of names; `id` is the prefix of its buttons. */
function exporting(id: string, list: () => Entry[], file: () => string, note: string) {
  const text = () => list().map(lineOf).join("\n");
  $(`${id}copy-all`).addEventListener("click", () => void copy(text(), note));
  $(`${id}txt`).addEventListener("click", () => download(`${file()}.txt`, "text/plain;charset=utf-8", `${text()}\n`));
  $(`${id}csv`).addEventListener("click", () => download(`${file()}.csv`, "text/csv;charset=utf-8", `\ufeff${asCSV(list())}`));
  $(`${id}json`).addEventListener("click", () => download(`${file()}.json`, "application/json", asJSON(list())));
}

// ----- kept names -----
function drawKept() {
  $("kept-count").textContent = `(${kept.length})`;
  $("kept-out").replaceChildren(...(kept.length ? kept.map(card) : [el("p", { className: "note" }, say.keptNone)]));
  for (const id of ["kept-copy-all", "kept-txt", "kept-csv", "kept-json", "kept-clear"]) $(id).toggleAttribute("disabled", kept.length === 0);
}

// ----- ways to write, readings -----
function readingHtml(text: string, reading?: string, kind?: NamePart["kind"]) {
  const span = el("span", { className: "kanji", lang: "ja" });
  const parts = reading ? checkReading(text, reading, kind).parts : null;
  span.innerHTML = renderRuby(text, reading, parts ?? []);
  return span;
}

function spellings(host: HTMLElement, list: ReturnType<typeof waysToWrite>) {
  host.replaceChildren(...(list.length ? list.slice(0, 60).map((s) => el("article", { className: "card small" }, readingHtml(s.kanji, s.hiragana, s.kind), el("span", { className: "romaji" }, `${s.romaji} · ${s.hiragana}`), el("span", { className: "facts" }, `${s.kind === "family" ? say.family : `${say.given}, ${genderWord(s.gender ?? "unisex")}`} · ${s.count.toLocaleString(lang)} ${say.people}`))) : [el("p", { className: "note" }, say.waysNone)]));
}

// ----- convert -----
function pairs(host: HTMLElement, rows: Array<[string, string | HTMLElement]>) {
  host.replaceChildren(...rows.flatMap(([k, v]) => [
    el("dt", {}, k),
    el("dd", typeof v === "string" && /[ぁ-ヿ一-鿿]/.test(v) ? { lang: "ja" } : {}, v),
  ]));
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
  pairs($("split-out"), s ? [
    [say.family, readingHtml(s.family, s.familyReading, "family")],
    [say.given, readingHtml(s.given, s.givenReading, "given")],
    [say.confidence, `${Math.round(s.confidence * 100)}%`],
  ] : []);
}
function check() {
  const name = ($("check-name") as HTMLInputElement).value.trim();
  const kana = ($("check-kana") as HTMLInputElement).value.trim();
  const out = $("check-out");
  if (!name || !kana) {
    out.textContent = "";
    return;
  }
  const r = checkReading(name, kana);
  out.textContent = say[r.verdict];
  if (r.verdict === "known") {
    const span = el("span", { lang: "ja" });
    span.innerHTML = renderRuby(normalizeWidth(name).replace(/\s/g, ""), normalizeKana(kana.replace(/\s/g, "")), r.parts ?? []);
    out.append(" ", span);
  } else if (r.parts) {
    out.append(" ", el("span", { lang: "ja" }, `(${r.parts.map((p) => `${p.char} ${p.reading}`).join(" · ")})`));
  }
  out.dataset.verdict = r.verdict;
}

// ----- tabs and start -----
let embedStarted = false;
function showTab(asked: string) {
  const tab = document.querySelector(`.panel[data-panel="${CSS.escape(asked)}"]`) ? asked : "generate";
  const panel = document.querySelector<HTMLElement>(`.panel[data-panel="${tab}"]`)!;
  const page = panel.closest<HTMLElement>(".fam-page")!;
  last[page.id] = tab;
  if (page.hidden) {
    $("tab-" + page.id).click();
    return;
  }
  state.tab = tab;
  for (const b of document.querySelectorAll<HTMLButtonElement>(".subviews button")) b.setAttribute("aria-pressed", String(b.dataset.tab === tab));
  for (const p of document.querySelectorAll<HTMLElement>(".panel")) p.hidden = p.dataset.panel !== tab;
  keep();
  if (tab === "embed" && !embedStarted) {
    embedStarted = true;
    startEmbedPanel();
  }
  if (tab === "hard" && !$("hard-out").childElementCount) $("hard-out").replaceChildren(...edgeCases().map((c) => { const one = card(partEntry(c.name)); one.prepend(el("span", { className: "case" }, c.case)); return one; }));
}
for (const b of document.querySelectorAll<HTMLButtonElement>(".subviews button")) {
  b.addEventListener("click", () => showTab(b.dataset.tab!));
}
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
seg("seg-format", "format", [["kanji", say.formatKanji], ["romaji", say.formatRomaji], ["both", say.formatBoth]], saveFormat);
seg("kept-seg-format", "format", [["kanji", say.formatKanji], ["romaji", say.formatRomaji], ["both", say.formatBoth]], saveFormat);
function saveFormat() {
  try {
    localStorage.setItem("nanori.demo.format", state.format);
  } catch {
    /* the choice stays in the address */
  }
  keep();
}
exporting("", () => onScreen, () => `nanori-${state.seed}`, "copied");
exporting("kept-", () => kept, () => "nanori-kept", "kept-copied");
$("kept-clear").addEventListener("click", () => {
  kept.slice().forEach(toggleKept);
});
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
drawKept();
const active = document.querySelector<HTMLElement>('[data-family-tabs] [aria-selected="true"]')?.getAttribute("aria-controls");
const initial = { lookup: "generate", browse: "kept", works: "convert", use: "embed" } as Record<string, string>;
const last = { ...initial };
function openPage(id: string) {
  if (last[id]) showTab(last[id]);
}
document.addEventListener("family-tab", (event) => {
  const id = (event as CustomEvent<{ tab: string }>).detail.tab;
  openPage(id);
});
const requested = document.querySelector<HTMLElement>(`.panel[data-panel="${CSS.escape(state.tab)}"]`);
if (location.hash && active && requested?.closest(".fam-page")?.id !== active) openPage(active);
else showTab(state.tab);
