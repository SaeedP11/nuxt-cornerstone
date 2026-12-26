<script setup lang="ts">
import { useMouseScroll } from './useMouseScroll'
import { computed, ref, watch } from 'vue'
import { imageTypes } from '../image-format'
import { modalityName, modalityCodes } from '../i18n/series'
import { useCornerstoneI18n } from '../composables/useCornerstoneI18n'
import { modalityKey, type DicomSeries } from '../composables/useDicomFiles'
import ViewerThumbnail from './ViewerThumbnail.vue'
import ViewerImage from './ViewerImage.vue'

const props = defineProps<{ series: DicomSeries[], activeSeriesUid: string | null }>()
defineEmits<{ select: [uid: string] }>()
const { t } = useCornerstoneI18n()
const strip = ref<HTMLElement>()
useMouseScroll(strip)
const tiles: Record<string, number> = {
  US: 4, DX: 5, MR: 0, CT: 6, RF: 7, MG: 8, XA: 9, PT: 10, PX: 11, OCT: 12, ES: 13, SM: 14,
  XR: 32, CR: 33, IO: 34, OPT: 35, GM: 36, NM: 31,
  OP: 16, XC: 17, SC: 18, OT: 19, SR: 20, PR: 21, RTIMAGE: 22, RTDOSE: 23, SEG: 24,
  PNG: 25, JPEG: 26, WEBP: 27, GIF: 28, BMP: 29, AVIF: 30,
}
const catalog = [...new Set([...Object.keys(tiles), ...modalityCodes.map(modalityKey), ...Object.keys(imageTypes)])]
const items = computed(() => {
  const loaded = new Map<string, DicomSeries>()
  for (const entry of props.series) {
    if (!entry.imageIds.length) continue
    const code = modalityKey(entry.format ?? entry.modality)
    if (!loaded.has(code) || entry.seriesInstanceUid === props.activeSeriesUid) loaded.set(code, entry)
  }
  return [...new Set([...catalog, ...loaded.keys()])].map(code => ({ code, entry: loaded.get(code) }))
})

// Each sheet uses equal square cells. Inset the crop to hide adjacent cells.
function position(tile: number) {
  const columns = tile >= 32 ? 3 : 4
  const rows = tile >= 32 ? 2 : 4
  const cell = tile % 16
  const offset = (index: number, count: number) => (index * 102 + 1) / (count * 102 - 100) * 100
  return {
    backgroundPosition: `${offset(cell % columns, columns)}% ${offset(Math.floor(cell / columns), rows)}%`,
    backgroundSize: `${columns * 102}% ${rows * 102}%`,
  }
}

watch(() => props.activeSeriesUid, () => {
  strip.value?.querySelector('.featured')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
}, { flush: 'post' })
</script>

<template>
  <section class="modalities">
    <h2>{{ t('app.modalities') }}</h2>
    <div ref="strip" class="cards">
      <button
        v-for="{ code, entry } in items"
        :key="code"
        :title="code"
        :disabled="!entry"
        :class="{ featured: entry?.seriesInstanceUid === activeSeriesUid }"
        :aria-pressed="entry?.seriesInstanceUid === activeSeriesUid"
        @click="entry && $emit('select', entry.seriesInstanceUid)"
      >
        <ViewerImage v-if="entry?.preview" :file="entry.preview" />
        <ViewerThumbnail v-else-if="entry" :key="entry.imageIds[0]" :image-id="entry.imageIds[0]!" />
        <span
          v-else
          class="sample"
          :class="tiles[code]! >= 32 ? 'specialty' : tiles[code]! >= 16 ? 'additional' : ''"
          :style="position(tiles[code]!)"
          aria-hidden="true"
        />
        <bdi>{{ modalityName(code) || t('app.unknownModality') }}</bdi>
      </button>
    </div>
  </section>
</template>
