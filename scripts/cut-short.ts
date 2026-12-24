import { createHash } from "node:crypto";

// the query service answers 200 and writes a Java error into the body when it runs out of time part-way, so the table stops short
export const cutShort = (text: string): boolean => text.includes("java.");

// The art-name list of 2026-12-06 stops short (2,684 of its 3,256 people). It stays as it is until the next larger version: the whole list
// changes the counts of given names, and with them most of what a seed gives. Known by its checksum, so no other cut file gets through.
export const KEPT_CUT_SHORT = "ef577c5dd09dbca4ee5cf804afb44faf1a9ba8b90525009772e780a99b99fcb3";

/** A downloaded table that must be fetched again: cut short, and not the one list kept that way. */
export const refused = (body: Buffer): boolean => cutShort(body.toString("utf8")) && createHash("sha256").update(body).digest("hex") !== KEPT_CUT_SHORT;
