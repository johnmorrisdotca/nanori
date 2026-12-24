/** Variation selectors pick the shape a kanji is drawn in (葛 with U+E0100); it is the same name with or without one. */
const SELECTORS = /[\ufe00-\ufe0f\u{e0100}-\u{e01ef}]/gu;
// almost no name has one, and looking first is much quicker than replacing: U+DB40 starts every selector past U+FFFF
const MAY_HAVE_ONE = /[\ufe00-\ufe0f\udb40]/;

export const withoutSelectors = (text: string): string => (MAY_HAVE_ONE.test(text) ? text.replace(SELECTORS, "") : text);

/** The characters of a text, each with the selectors that follow it. */
export const characters = (text: string): string[] => (MAY_HAVE_ONE.test(text) ? (text.match(/[\s\S][\ufe00-\ufe0f\u{e0100}-\u{e01ef}]*/gu) ?? []) : [...text]);
