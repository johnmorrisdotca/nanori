/** Variation selectors pick the shape a kanji is drawn in (葛 with U+E0100); it is the same name with or without one. */
const SELECTORS = /[\ufe00-\ufe0f\u{e0100}-\u{e01ef}]/gu;

export const withoutSelectors = (text: string): string => text.replace(SELECTORS, "");

/** The characters of a text, each with the selectors that follow it. */
export const characters = (text: string): string[] => text.match(/[\s\S][\ufe00-\ufe0f\u{e0100}-\u{e01ef}]*/gu) ?? [];
