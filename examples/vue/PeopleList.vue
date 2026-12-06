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
