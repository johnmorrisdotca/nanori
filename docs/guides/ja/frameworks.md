---
title: "React、Vue、Svelte、Angular"
section: how-to
order: 10
description: "生成した人をReact、Vue、Svelte、Angularのコンポーネントで表示し、サーバーでも同じ人を描画します。"
---

`people` は、同じシード値なら同じ答えを返すふつうの関数なので、コンポーネントの描画中に呼べます。非同期の処理も、データの取得もありません。サーバーでの描画（SSR）でも、その後のハイドレーションでも、同じ名前が出ます。人の一覧は、メモ化した値、computed、signal に入れて、シード値が変わったときだけ作り直してください。名前はただのテキストなので、テキストとして表示すれば、安全なものとして指定する必要はありません。

下のコンポーネントは、シード値ごとに5人を表示します。どれも、[`pnpm test:usage`](typescript-and-node.md) がビルドして、ブラウザで開くファイルそのものです。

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

サーバーでは、同じコンポーネントが文字列として描画され、ハイドレーション後のページにも同じ人が出ます。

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

## どのエントリを読み込むか

メインのエントリは、ミニファイ後で約300 KB（gzipで124 KB）です。よくある名字2,000件と下の名前3,024件が入っているからです。コンポーネントで読み込むのはこれです。`/full` は1.2 MB、`/jmnedict` は4 MBです。これらは、コンポーネントの先頭ではなく、画面で必要になったときに動的な `import()` で読み込んでください。コンポーネントがかなの変換だけを使うなら、`@johnmorrisdotca/nanori/kana` と `/romaji` が3〜5 KBです。

## ふりがなをルビで表示する

名前をふりがなつきで表示するには、`ruby(name)` を使います。`<ruby>` と `<rt>` を使ったHTMLが返り、すべての文字はエスケープされています。HTMLとして入れるのはその値だけにしてください（`dangerouslySetInnerHTML`、`v-html`、`{@html …}`、`[innerHTML]`）。名前のほかの部分は、ふつうのテキストのままにします。
