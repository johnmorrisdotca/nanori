// the query service answers 200 and writes a Java error into the body when it runs out of time part-way, so the table stops short
export const cutShort = (text: string): boolean => text.includes("java.");
