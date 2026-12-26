<script setup lang="ts">
import { frameLabel, modalityName, seriesName } from '../i18n/series'
import { ref, shallowRef, watch } from 'vue'
import { useCornerstoneI18n } from '../composables/useCornerstoneI18n'
import type { Types as CoreTypes } from '@cornerstonejs/core';

import ViewerImage from './ViewerImage.vue'
import { CornerstoneViewport } from '#components';

const props = defineProps<{
  patient?: import('./patient').ViewerPatient;
  series?: import('../composables/useDicomFiles').DicomSeries;
  comparing: boolean;
  activeTool: string;
  imageIds: string[];
  imageIndex: number;
}>();

const emit = defineEmits<{
  ready: [viewport: CoreTypes.IStackViewport];
  error: [error: Error];
  'update:imageIndex': [index: number];
  'drop-files': [files: File[]];
}>();

const { t } = useCornerstoneI18n();

const viewport = shallowRef<CoreTypes.IStackViewport>();
const rulerHeight = ref(0);
function scale() {
  const vp = viewport.value;
  rulerHeight.value = 0
  if (!vp?.getImageData()?.hasPixelSpacing) return;
  const height = vp.element.clientHeight;
  const pixels = (height * 100) / (2 * vp.getCamera().parallelScale!);
  rulerHeight.value = pixels > height * 0.6 ? 0 : pixels;
}

const pinned = ref(0);
watch(
  () => props.comparing,
  () => {
    pinned.value = props.imageIndex;
  },
);
const dragging = ref(false);

function onDrop(event: DragEvent) {
  dragging.value = false;
  emit('drop-files', Array.from(event.dataTransfer?.files ?? []));
}
</script>

<template>
  <main
    class="stage relative flex min-h-0 min-w-0 flex-1"
    dir="ltr"
    :class="[dragging && 'outline-2 -outline-offset-8 outline-[var(--p-primary-color)] outline-dashed']"
    @dragover.prevent="dragging = true"
    @dragleave.prevent="dragging = false"
    @drop.prevent="onDrop"
  >
    <ViewerImage
      v-if="series?.preview"
      :file="series.preview"
      @error="emit('error', new Error(t('app.decodeError')))"
    />
    <CornerstoneViewport
      v-else-if="imageIds.length"

      :image-ids="imageIds"
      :image-index="imageIndex"
      :default-tool="activeTool"
      @error="emit('error', $event)"
      @ready="
        viewport = $event;

        emit('ready', $event);
      "
      @image-rendered="scale"
      @image-index-change="emit('update:imageIndex', $event)"
    />

    <p v-else data-tour="viewer-empty" class="m-auto max-w-prose px-4 text-center text-[var(--light)]">
      {{ t('app.empty') }}
    </p>
    <CornerstoneViewport
      v-if="comparing && imageIds.length && !series?.preview"
      :image-ids="imageIds"
      :image-index="pinned"
      :default-tool="false"
      @error="emit('error', $event)"
    />
    <template v-if="imageIds.length">
      <div v-if="rulerHeight && !comparing && !series?.preview" class="overlay scale-marker">
        <div :style="{ height: rulerHeight + 'px' }" />
        10 cm
      </div>
      <div class="overlay top-left">
        <template v-if="series?.format">{{ series.format }}<br></template>
        <template v-else-if="series">
          <bdi :title="series.description ?? undefined">{{ seriesName(series.description, series.seriesNumber) }}</bdi><br>
          <bdi>{{ modalityName(series.modality) }}</bdi><br>
        </template>
        {{ frameLabel(imageIndex, imageIds.length) }}
      </div>
      <div v-if="patient" class="overlay top-right">{{ patient.name }}<br>{{ patient.code }}</div>
    </template>
  </main>
</template>
