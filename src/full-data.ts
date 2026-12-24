/** The one full data set, shared by `/full` and `/tags` so that a page using both reads it once. */
import famousCore from "./data/famous-core.ts";
import famousMore from "./data/famous-more.ts";
import givenCore from "./data/given-core.ts";
import givenMore from "./data/given-more.ts";
import kanjiAll from "./data/kanji-all.ts";
import surnamesCore from "./data/surnames-core.ts";
import surnamesMore from "./data/surnames-more.ts";
import { createNanori } from "./nanori.ts";

export const full = /* @__PURE__ */ createNanori(() => ({ surnames: [surnamesCore, surnamesMore], given: [givenCore, givenMore], kanji: [kanjiAll], famous: [famousCore, famousMore] }));
