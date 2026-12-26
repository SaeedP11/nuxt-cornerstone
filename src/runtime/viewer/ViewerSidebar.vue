<script setup lang="ts">
import { useMouseScroll } from './useMouseScroll'
import { frameLabel } from '../i18n/series'
import { ref, computed, watch } from 'vue'
import { useCornerstoneI18n } from '../composables/useCornerstoneI18n'
import type { DicomSeries } from '../composables/useDicomFiles';


import ViewerImage from './ViewerImage.vue'
import ViewerThumbnail from './ViewerThumbnail.vue';

const props = defineProps<{
  series: DicomSeries[];
  activeSeriesUid: string | null;
  imageIds: string[];
  imageIndex: number;
}>();
const emit = defineEmits<{ select: [uid: string]; scrub: [index: number] }>();
const { t } = useCornerstoneI18n();
const report = ref(false);
const list = ref<HTMLElement>();
useMouseScroll(list)
const entries = computed(() =>
  props.series.length
    ? props.series.map((s) => ({ id: s.imageIds[0]!, label: s.label, selected: s.seriesInstanceUid === props.activeSeriesUid }))
    : props.imageIds.map((id, i) => ({ id, label: frameLabel(i, props.imageIds.length), selected: i === props.imageIndex })),
);

watch(
  () => [props.imageIndex, props.activeSeriesUid],
  () => {
    list.value?.querySelector('[aria-current=true]')?.scrollIntoView({ block: 'nearest' });
  },
  { flush: 'post' },
);
</script>

<template>
  <aside class="series-panel">
    <div class="tabs" data-tour="viewer-series">
      <button :aria-pressed="!report" @click="report = false">{{ t('app.series.heading') }}</button>
      <button data-tour="viewer-report" :aria-pressed="report" @click="report = true">{{ t('app.report') }}</button>
    </div>
    <div v-if="report" class="grid gap-3 overflow-auto text-xs">
      <slot />
    </div>
    <template v-else>
      <button class="scroll" :aria-label="t('app.previous')" @click="list?.scrollBy({ top: -165, behavior: 'smooth' })">
        <i class="pi pi-chevron-up" />
      </button>
      <div ref="list" class="thumbnails" dir="ltr">
        <button
          v-for="(entry, i) in entries"
          :key="entry.id + i"
          :aria-current="entry.selected"
          :title="entry.label"
          @click="series.length ? emit('select', series[i]!.seriesInstanceUid) : emit('scrub', i)"
        >
          <ViewerImage v-if="series[i]?.preview" :file="series[i]!.preview!" />
          <ViewerThumbnail v-else :image-id="entry.id" />
          <span class="series-caption" dir="auto">{{ entry.label }}</span>
        </button>
      </div>
      <button class="scroll" :aria-label="t('app.next')" @click="list?.scrollBy({ top: 165, behavior: 'smooth' })">
        <i class="pi pi-chevron-down" />
      </button>
    </template>
  </aside>
</template>
