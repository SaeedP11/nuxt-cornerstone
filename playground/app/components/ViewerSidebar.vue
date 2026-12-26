<script setup lang="ts">
import { tileStyle } from '../utils/demo'
import type { DicomSeries } from '../../../src/runtime/composables/useDicomFiles'

const props = defineProps<{
  series: DicomSeries[]
  activeSeriesUid: string | null
  imageIds: string[]
  imageIndex: number
  demo: boolean
}>()
const emit = defineEmits<{ select: [uid: string], scrub: [index: number] }>()
const { t } = useCornerstoneI18n()
const report = ref(false)
const list = ref<HTMLElement>()
const entries = computed(() => props.series.length
  ? props.series.map(s => ({ id: s.imageIds[0]!, label: s.label, selected: s.seriesInstanceUid === props.activeSeriesUid }))
  : props.imageIds.map((id, i) => ({ id, label: `${i + 1} / ${props.imageIds.length}`, selected: i === props.imageIndex })))

watch(() => [props.imageIndex, props.activeSeriesUid], () => {
  list.value?.querySelector('[aria-current=true]')?.scrollIntoView({ block: 'nearest' })
}, { flush: 'post' })
</script>

<template>
  <aside class="series-panel">
    <div class="tabs">
      <button :aria-pressed="!report" @click="report = false">{{ t('app.series.heading') }}</button>
      <button :aria-pressed="report" @click="report = true">{{ t('app.report') }}</button>
    </div>
    <div v-if="report" class="grid gap-3 overflow-auto text-xs">
      <slot />
    </div>
    <template v-else>
      <button class="scroll" :aria-label="t('app.previous')" @click="list?.scrollBy({ top: -165, behavior: 'smooth' })"><i class="pi pi-chevron-up" /></button>
      <div ref="list" class="thumbnails" dir="ltr">
        <button
          v-for="(entry, i) in entries" :key="entry.id + i"
          :aria-current="entry.selected" :title="entry.label"
          @click="series.length ? emit('select', series[i]!.seriesInstanceUid) : emit('scrub', i)"
        >
          <span v-if="demo" class="atlas" :style="tileStyle(demoTiles[i]!)" />
          <ViewerThumbnail v-else :image-id="entry.id" />
          <span class="block truncate">{{ entry.label }}</span>
        </button>
      </div>
      <button class="scroll" :aria-label="t('app.next')" @click="list?.scrollBy({ top: 165, behavior: 'smooth' })"><i class="pi pi-chevron-down" /></button>
    </template>
  </aside>
</template>
