<script setup lang="ts">

import { ProgressBar } from 'primevue';

defineProps<{
  label: string;
  /** `null` while there is nothing countable to count. */
  value: number | null;
}>();
</script>

<template>
  <div class="border-outline bg-surface flex items-center gap-3 border-b px-4 py-2">
    <ProgressBar :mode="value === null ? 'indeterminate' : 'determinate'" :value="value ?? 0" class="h-2 flex-1" />
    <span class="text-muted-400 w-56 text-end text-sm tabular-nums">{{ label }}</span>
  </div>
</template>
