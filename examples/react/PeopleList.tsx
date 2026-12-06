import { people } from "@johnmorrisdotca/nanori";
import { useMemo } from "react";

export function PeopleList({ seed }: { seed: string }) {
  const rows = useMemo(() => people({ count: 5, seed, today: "2026-12-07" }), [seed]);
  return (
    <ul id="people" lang="ja">
      {rows.map((one) => (
        <li key={one.name.kanji + one.name.hiragana}>
          {one.name.kanji} {one.name.romaji}
        </li>
      ))}
    </ul>
  );
}
