import { checkGivenName, type Era, type Person, type PersonOptions, people } from "@johnmorrisdotca/nanori";

const era: Era = "showa";
const options: PersonOptions = { seed: "typed", era, gender: "female", today: "2026-12-07" };
const first: Person | undefined = people({ count: 3, ...options })[0];
console.log(first?.name.kanji, first?.birthYear, checkGivenName("翔太").ok);

export function refused(): void {
  // @ts-expect-error "heian" is not an era
  void people({ era: "heian" });
}
