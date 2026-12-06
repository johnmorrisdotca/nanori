<script lang="ts">
import { people } from "@johnmorrisdotca/nanori";

let { seed }: { seed: string } = $props();
const rows = $derived(people({ count: 5, seed, today: "2026-12-07" }));
</script>

<ul id="people" lang="ja">
  {#each rows as one (one.name.kanji + one.name.hiragana)}
    <li>{one.name.kanji} {one.name.romaji}</li>
  {/each}
</ul>
