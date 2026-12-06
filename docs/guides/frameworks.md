---
title: "React, Vue, Svelte and Angular"
section: how-to
order: 10
description: "Show generated people in a component of React, Vue, Svelte or Angular, and render the same people on a server."
---

`people` is a plain function that gives the same answer for the same seed, so a component can call it while it renders: nothing is awaited, nothing is fetched, and a server render and the page that takes over from it show the same names. Keep the people in a memo, a computed value or a signal so that they are made again only when the seed changes. The names are plain text: show them as text and nothing needs to be marked safe.

These components show five people for a seed. Each is the file that [`pnpm test:usage`](typescript-and-node.md) builds and opens in a browser.

## React

```tsx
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
```

```tsx
import { createRoot } from "react-dom/client";
import { PeopleList } from "./PeopleList";

createRoot(document.getElementById("root")!).render(<PeopleList seed="demo" />);
```

On a server, the same component renders to a string, and the page that hydrates it shows the same people:

```tsx
import { renderToString } from "react-dom/server";
import { PeopleList } from "./PeopleList";

console.log(renderToString(<PeopleList seed="demo" />));
```

## Vue

```vue
<script setup lang="ts">
import { people } from "@johnmorrisdotca/nanori";
import { computed } from "vue";

const props = defineProps<{ seed: string }>();
const rows = computed(() => people({ count: 5, seed: props.seed, today: "2026-12-07" }));
</script>

<template>
  <ul id="people" lang="ja">
    <li v-for="one in rows" :key="one.name.kanji + one.name.hiragana">{{ one.name.kanji }} {{ one.name.romaji }}</li>
  </ul>
</template>
```

```ts no-check
import { createApp } from "vue";
import PeopleList from "./PeopleList.vue";

createApp(PeopleList, { seed: "demo" }).mount("#app");
```

## Svelte

```svelte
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
```

```ts no-check
import { mount } from "svelte";
import PeopleList from "./PeopleList.svelte";

mount(PeopleList, { target: document.getElementById("app")!, props: { seed: "demo" } });
```

## Angular

```ts no-check
import { Component, Input, type OnChanges, signal } from "@angular/core";
import { type Person, people } from "@johnmorrisdotca/nanori";

@Component({
  selector: "app-people-list",
  standalone: true,
  template: `
    <ul id="people" lang="ja">
      @for (one of rows(); track one.name.kanji + one.name.hiragana) {
        <li>{{ one.name.kanji }} {{ one.name.romaji }}</li>
      }
    </ul>
  `,
})
export class PeopleListComponent implements OnChanges {
  @Input() seed = "demo";
  readonly rows = signal<readonly Person[]>(this.make());

  ngOnChanges(): void {
    this.rows.set(this.make());
  }

  private make(): Person[] {
    return people({ count: 5, seed: this.seed, today: "2026-12-07" });
  }
}
```

```ts no-check
import "@angular/compiler";
import { provideZonelessChangeDetection } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { PeopleListComponent } from "./people-list.component";

void bootstrapApplication(PeopleListComponent, { providers: [provideZonelessChangeDetection()] });
```

## Which entry to import

The main import is about 300 KB minified (124 KB gzipped), because it holds the 2,000 most common family names and 3,024 given names. That is what a component should import. The `/full` entry is 1.2 MB, and `/jmnedict` 4 MB: load them with a dynamic `import()` when a screen needs them, not at the top of a component. If a component only converts kana, `@johnmorrisdotca/nanori/kana` and `/romaji` are 3 to 5 KB.

## Ruby for furigana

To show a name with its furigana, `ruby(name)` gives HTML with `<ruby>` and `<rt>` elements, with every character escaped. Set it as HTML only for that value (`dangerouslySetInnerHTML`, `v-html`, `{@html …}` or `[innerHTML]`); the rest of the name is plain text.
