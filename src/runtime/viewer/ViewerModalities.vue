<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { imageTypes } from '../image-format'
import { modalityName, modalityCodes } from '../i18n/series'
import { useCornerstoneI18n } from '../composables/useCornerstoneI18n'
import { modalityKey, type DicomSeries } from '../composables/useDicomFiles'
import ViewerThumbnail from './ViewerThumbnail.vue'
import ViewerImage from './ViewerImage.vue'

const props = defineProps<{ series: DicomSeries[], activeSeriesUid: string | null }>()
const emit = defineEmits<{ select: [uid: string] }>()
const { t } = useCornerstoneI18n()
const strip = ref<HTMLElement>()
const dialog = ref<HTMLDialogElement>()
const rowWidth = ref(0)
const gap = 6
let observer: ResizeObserver | undefined
onMounted(() => {
  observer = new ResizeObserver(([box]) => {
    if (!box?.contentRect.width) return
    rowWidth.value = box.contentRect.width
  })
  observer.observe(strip.value!)
})
onBeforeUnmount(() => observer?.disconnect())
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

// More occupies one full cell whenever the catalog exceeds the available columns.
const columns = computed(() => {
  if (!rowWidth.value) return Math.min(7, items.value.length)
  const target = rowWidth.value < 400 ? 88 : 104
  return Math.min(items.value.length, Math.max(2, Math.floor((rowWidth.value + gap) / (target + gap))))
})
const capacity = computed(() => columns.value === items.value.length ? columns.value : columns.value - 1)
const cardWidth = computed(() => (rowWidth.value + gap) / columns.value - gap)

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

const prioritized = computed(() => {
  const priority = (entry?: DicomSeries) => !entry ? 0 : entry.seriesInstanceUid === props.activeSeriesUid ? 2 : 1
  return [...items.value].sort((a, b) => priority(b.entry) - priority(a.entry))
})

function select(entry?: DicomSeries) {
  if (!entry) return
  if (dialog.value?.open) dialog.value.close()
  emit('select', entry.seriesInstanceUid)
}
</script>

<template>
  <section
    class="modalities"
    :style="{ '--type-gap': gap + 'px', '--type-width': rowWidth ? cardWidth + 'px' : '104px' }"
  >
    <h2>{{ t('app.modalities') }}</h2>
    <div ref="strip" class="type-row">
      <div class="cards">
        <button
          v-for="{ code, entry } in prioritized.slice(0, capacity)"
          :key="code"
          type="button"
          :title="code"
          :disabled="!entry"
          :class="{ featured: entry?.seriesInstanceUid === activeSeriesUid }"
          :aria-pressed="entry?.seriesInstanceUid === activeSeriesUid"
          @click="select(entry)"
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
      <button
        v-if="items.length > capacity"
        type="button"
        class="more-types"
        aria-haspopup="dialog"
        @click="dialog?.showModal()"
      >
        <span aria-hidden="true">•••</span><bdi>{{ t('app.more') }}</bdi>
      </button>
    </div>
    <dialog ref="dialog" class="type-picker" :aria-label="t('app.modalities')" @keydown.stop>
      <header>
        <h2>{{ t('app.modalities') }}</h2>
        <button type="button" :aria-label="t('app.closeTypes')" @click="dialog?.close()">×</button>
      </header>
      <div class="type-grid">
        <button
          v-for="{ code, entry } in prioritized"
          :key="code"
          type="button"
          :title="code"
          :disabled="!entry"
          :aria-pressed="entry?.seriesInstanceUid === activeSeriesUid"
          @click="select(entry)"
        >
          <span
            v-if="tiles[code] != null"
            class="sample"
            :class="tiles[code]! >= 32 ? 'specialty' : tiles[code]! >= 16 ? 'additional' : ''"
            :style="position(tiles[code]!)"
            aria-hidden="true"
          />
          <bdi>{{ modalityName(code) || t('app.unknownModality') }}</bdi>
        </button>
      </div>
    </dialog>
  </section>
</template>
