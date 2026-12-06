/** Seeded random numbers: the same seed gives the same numbers on every machine and in every browser. */

/** A source of numbers in [0, 1). */
export type Random = () => number;

function hash(seed: string): [number, number, number, number] {
  let h1 = 1779033703;
  let h2 = 3144134277;
  let h3 = 1013904242;
  let h4 = 2773480762;
  for (let i = 0; i < seed.length; i++) {
    const k = seed.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  return [(h1 ^ h2 ^ h3 ^ h4) >>> 0, (h2 ^ h1) >>> 0, (h3 ^ h1) >>> 0, (h4 ^ h1) >>> 0];
}

/**
 * A seeded random number generator (sfc32): the same seed gives the same numbers on every machine and in every browser. With no seed it draws one from `Math.random`. A number seed is used as its decimal text, so 7 and "7" are the same.
 *
 * @param seed The seed, a string or a number.
 * @returns A function that returns the next number in [0, 1) each time it is called.
 * @example
 * ```ts
 * import { createRandom } from "@johnmorrisdotca/nanori";
 *
 * const a = createRandom("seed");
 * const b = createRandom("seed");
 * console.log(a() === b(), a() === b());
 * ```
 */
export function createRandom(seed?: string | number): Random {
  let [a, b, c, d] = hash(seed === undefined ? String(Math.random()) : String(seed));
  const next = () => {
    a |= 0;
    b |= 0;
    c |= 0;
    d |= 0;
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
  for (let i = 0; i < 12; i++) next();
  return next;
}

/** An index into `cumulative` (running totals of the weights), chosen in proportion to each weight. */
export function pickWeighted(cumulative: ArrayLike<number>, random: Random): number {
  const total = cumulative[cumulative.length - 1] ?? 0;
  const target = random() * total;
  let lo = 0;
  let hi = cumulative.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (cumulative[mid]! > target) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}
