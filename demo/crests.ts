// Which crests a family name has, from the small table the site build writes from Kamon Crests (scripts/crest-table.ts), and the crest's own drawing
// loaded from the CDN when a card shows it.
export interface CrestTable {
  version: string;
  crests: Record<string, Record<string, string[]>>;
  numbers: Record<string, number>;
}

/** The crests of a family name, first one first: the ones named for its kanji and its reading in hiragana, then the ones named for the kanji alone. */
export function crestsFor(table: CrestTable, kanji: string, hiragana: string): string[] {
  const reading = table.crests[kanji];
  if (reading === undefined) return [];
  return [...new Set([...(reading[hiragana] ?? []), ...(reading[""] ?? [])])];
}

export const crestAddress = (table: CrestTable, id: string) => `https://hyakumon.com/mon/${table.numbers[id]}/${id}`;

const drawings = new Map<string, Promise<string | null>>();
/** The crest's SVG, loaded once from jsDelivr at the version the table was made from; null when it cannot be loaded. */
export function crestSvg(table: CrestTable, id: string): Promise<string | null> {
  let drawing = drawings.get(id);
  if (drawing === undefined) {
    drawing = import(/* @vite-ignore */ `https://cdn.jsdelivr.net/npm/@johnmorrisdotca/kamon-crests@${table.version}/dist/crests/${id}.js`).then((module: { default: string }) => module.default).catch(() => {
      // the next card asks again
      drawings.delete(id);
      return null;
    });
    drawings.set(id, drawing);
  }
  return drawing;
}
