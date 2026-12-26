<script setup lang="ts">
import type { Types as CoreTypes } from '@cornerstonejs/core'

const props = defineProps<{
  demo: boolean
  comparing: boolean
  activeTool: string
  imageIds: string[]
  imageIndex: number
}>()

const emit = defineEmits<{
  'ready': [viewport: CoreTypes.IStackViewport]
  'error': [error: Error]
  'update:imageIndex': [index: number]
  'drop-files': [files: File[]]
}>()

const { t, isRtl } = useCornerstoneI18n()

const viewport = shallowRef<CoreTypes.IStackViewport>()
const rulerHeight = ref(0)
function scale() {
  const vp = viewport.value
  if (!vp || !props.demo) return
  const height = vp.element.clientHeight
  const pixels = height * 100 / (2 * vp.getCamera().parallelScale!)
  rulerHeight.value = pixels > height * 0.6 ? 0 : pixels
}

const pinned = ref(0)
watch(() => props.comparing, () => {
  pinned.value = props.imageIndex
})
const dragging = ref(false)

function onDrop(event: DragEvent) {
  dragging.value = false
  emit('drop-files', Array.from(event.dataTransfer?.files ?? []))
}
</script>

<template>
  <main
    class="stage relative flex min-h-0 min-w-0 flex-1" dir="ltr"
    :class="[demo && 'py-1', dragging && 'outline-2 -outline-offset-8 outline-dashed outline-[var(--p-primary-color)]']"
    @dragover.prevent="dragging = true"
    @dragleave.prevent="dragging = false"
    @drop.prevent="onDrop"
  >
    <CornerstoneViewport
      v-if="imageIds.length"
      :key="String(demo)"
      :image-ids="imageIds"
      :image-index="imageIndex"
      :default-tool="activeTool"
      @error="emit('error', $event)"
      @ready="viewport = $event; scale(); emit('ready', $event)"
      @image-rendered="scale"
      @image-index-change="emit('update:imageIndex', $event)"
    />

    <p
      v-else
      class="m-auto max-w-prose px-4 text-center text-[var(--p-text-muted-color)]"
    >
      {{ t('app.empty') }}
    </p>
    <CornerstoneViewport
      v-if="comparing && imageIds.length"
      :image-ids="imageIds"
      :image-index="pinned"
      :default-tool="false"
      @error="emit('error', $event)"
    />
    <template v-if="demo">
      <div v-if="rulerHeight && !comparing" class="overlay scale-marker">
        <div :style="{ height: rulerHeight + 'px' }" />
        10 cm
      </div>
      <div class="overlay top-left">MRI Brain<br>MR<br>Se: {{ ['T2 AX', 'SAG', 'COR', 'T2 AX', 'T2 AX'][imageIndex] }}<br>Im: {{ imageIndex + 1 }} / {{ imageIds.length }}</div>
      <div class="overlay top-right">{{ isRtl ? 'محمد احمدی' : 'Mohammad Ahmadi' }}<br>ID: 0079854321<br>M / 58Y<br>{{ t('app.demo') }}</div>
      <div class="overlay bottom-left">TR: 5200 ms<br>TE: 120 ms<br>Slice: 5.0 mm<br>FOV: 240 mm</div>
    </template>
  </main>
</template>
