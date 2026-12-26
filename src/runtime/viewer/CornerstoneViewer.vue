<script setup lang="ts">
import { ref, shallowRef, watch, type Ref } from 'vue'
import { useDicomStudy } from '../composables/useDicomStudy'
import { useCornerstoneTools } from '../composables/useCornerstoneTools'
import { useCornerstoneI18n } from '../composables/useCornerstoneI18n'
import { useMeasurements } from '../composables/useMeasurements'
import { useAnnotationReport } from '../composables/useAnnotationReport'
import { useViewerShortcuts } from '../composables/useViewerShortcuts'
import { useStackCine } from '../composables/useStackCine'
import type { Types as CoreTypes } from '@cornerstonejs/core';

import { Message } from 'primevue';

import ViewerStage from './ViewerStage.vue';
import ViewerHeader from './ViewerHeader.vue';
import ViewerSidebar from './ViewerSidebar.vue';
import { CORNERSTONE_TOOLS as TOOLS } from './tools';
import ViewerToolRail from './ViewerToolRail.vue';
import ViewerProgress from './ViewerProgress.vue';
import ViewerScrubber from './ViewerScrubber.vue';
import ViewerModalities from './ViewerModalities.vue';
import ViewerShortcutsDialog from './ViewerShortcutsDialog.vue';
import type { ViewerPatient } from './patient'
defineProps<{ patient?: ViewerPatient, hideHeaderSettings?: boolean }>()
const emit = defineEmits<{ patientChange: [id: string | null] }>()
const study = useDicomStudy({ includeImages: true });
defineExpose({ openUrls: study.openUrls, openFiles: study.openAny, clear: study.clear })
const {
  imageIds,
  imageIndex,
  maxIndex,
  series,
  activeSeriesUid,
  activeSeries: current,
  modalitySeries,
  progress,
  progressLabel,
  progressValue,
  problemText,
  rejectedText,
  sourceLabel,
  busy,
} = study;

const header = ref<{ open: () => void; report: () => void }>();
const workspace = ref<HTMLElement>();
const sidebar = ref(true);
const comparing = ref(false);
function selectSeries(uid: string) {
  if (uid !== activeSeriesUid.value) study.selectSeries(uid)
}
watch(current, item => emit('patientChange', item?.patientId ?? null), { flush: 'sync' })

function fullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else workspace.value?.requestFullscreen();
}

const tools = useCornerstoneTools();
const { t, isRtl } = useCornerstoneI18n();

const activeTool = ref('WindowLevelTool');
const viewport = shallowRef<CoreTypes.IStackViewport | null>(null);
const helpVisible = ref(false);

const annotations = useAnnotationReport(viewport);
const measurements = useMeasurements(viewport);
const cine = useStackCine(imageIds, imageIndex);

/** Shown when a JSON file arrives before there is anything to draw it on. */
const annotationNotice = ref<string | null>(null);

function isAnnotationFile(file: File): boolean {
  return /\.json$/i.test(file.name) || file.type === 'application/json';
}

/**
 * Sort a picked or dropped selection into images and reports.
 *
 * Dropping a study and its report together is the natural gesture once both
 * exist, so the stage accepts either without asking the user which button to
 * use. A report on its own needs images to match against, which is a thing to
 * say rather than to silently ignore.
 */
async function handleFiles(files: File[]) {
  let report: File | undefined
  const images: File[] = []
  for (const file of files) {
    if (isAnnotationFile(file)) {
      const prefix = (await file.slice(0, 256).text()).trimStart()
      if (prefix.startsWith('{') || prefix.startsWith('[')) {
        report ??= file
        continue
      }
    }
    images.push(file)
  }

  annotationNotice.value = null;
  if (images.length) await study.openAny(images);

  if (!report) return;
  if (!images.length && !imageIds.value.length) {
    annotationNotice.value = t('app.annotations.needImages');
    return;
  }
  openAnnotations(report);
}

/**
 * Boxes are placed through the loaded slices' image planes, so a report
 * dropped alongside a study has to wait for that study to finish opening.
 */
async function openAnnotations(file: File) {
  annotationNotice.value = null;
  await settled(busy);
  if (current.value?.preview || !imageIds.value.length) {
    annotationNotice.value = t('app.annotations.needImages');
    return;
  }
  await annotations.open(file);
}

/** Resolve once `flag` is false, so a report can queue behind a study. */
function settled(flag: Ref<boolean>): Promise<void> {
  if (!flag.value) return Promise.resolve();
  return new Promise((resolve) => {
    const stop = watch(flag, (value) => {
      if (value) return;
      stop();
      resolve();
    });
  });
}

/**
 * Boxes are keyed to the imageIds that were loaded when they were drawn, so a
 * new stack — another series, another study, or none — discards them.
 *
 * `flush: 'sync'` matters: a report dropped together with its study is drawn as
 * soon as the study finishes loading, and a watcher that ran on the next tick
 * would run after that and erase the boxes it was meant to precede.
 */
watch(
  imageIds,
  (next) => {
    comparing.value = false;
    annotations.reset();
    // The stage unmounts the viewport when the last image goes, and the viewport
    // it emitted is disabled from that point on. Dropping the reference keeps
    // everything that reads it — the measurement counts among them — from
    // questioning an object Cornerstone has already taken apart.
    if (!next.length || current.value?.preview) viewport.value = null;
  },
  { flush: 'sync' },
);

async function selectTool(className: string) {
  activeTool.value = className;
  await tools.setActive(className);
}

function resetCamera() {
  viewport.value?.resetCamera();
  viewport.value?.render();
}

/**
 * Moving through the stack by hand takes over from the player.
 *
 * Only the deliberate moves — the scrubber and the keyboard — go through here.
 * The viewport's own `imageIndexChange` must not, because cine advancing a
 * frame is exactly what raises it, and pausing on that would stop playback on
 * its first frame.
 */
function scrubTo(index: number) {
  cine.pause();
  imageIndex.value = index;
}

useViewerShortcuts(
  {
    isEnabled: () => imageIds.value.length > 0,
    step: (delta) => {
      cine.pause();
      study.step(delta);
    },
    first: () => scrubTo(0),
    last: () => scrubTo(maxIndex.value),
    stepSeries: delta => study.stepSeries(delta, modalitySeries.value),
    setTool: selectTool,
    resetViewport: resetCamera,
    togglePlay: cine.toggle,
    // Only what is selected. Deleting whatever happened to be on the slice would
    // make a stray Delete keypress destroy work the reader never pointed at.
    deleteMeasurement: () => measurements.deleteSelected(),
    toggleHelp: () => (helpVisible.value = !helpVisible.value),
  },
  { tools: TOOLS },
);

</script>

<template>
  <div class="workstation" :dir="isRtl ? 'rtl' : 'ltr'">
    <ViewerHeader
      ref="header"
      :hide-settings="hideHeaderSettings"
      :patient="patient"
      :source="sourceLabel"
      :busy="busy"
      :has-images="imageIds.length > 0"
      :preview="!!current?.preview"
      :annotations-busy="annotations.busy.value"
      :annotations-loaded="annotations.loaded.value"
      :annotations-visible="annotations.visible.value"
      data-tour="viewer-header"
      @urls="study.openUrls"
      @open="handleFiles"
      @open-annotations="openAnnotations"
      @toggle-annotations="annotations.toggle"
      @clear="study.clear"
      @show-help="helpVisible = true"
    />

    <ViewerProgress v-if="progress" :label="progressLabel" :value="progressValue" />

    <Message v-if="problemText" severity="warn" :closable="false" class="m-0 rounded-none">
      {{ problemText }}
    </Message>

    <!-- Why an annotation file could not be read, or could not be matched yet. -->
    <Message v-if="annotations.failure.value ?? annotationNotice" severity="warn" :closable="false" class="m-0 rounded-none">
      {{ annotations.failure.value ?? annotationNotice }}
    </Message>

    <!-- What it held. Informational: the boxes are already on screen. -->
    <Message v-if="annotations.summaryText.value" severity="info" :closable="false" class="m-0 rounded-none">
      {{ annotations.summaryText.value }}
    </Message>

    <!-- What the guard turned away. Not a problem: the rest still loaded. -->
    <Message v-if="rejectedText" severity="info" :closable="false" class="m-0 rounded-none">
      {{ rejectedText }}
    </Message>

    <div ref="workspace" class="workspace">
      <ViewerSidebar
        v-if="sidebar && imageIds.length"
        :series="modalitySeries"
        :active-series-uid="activeSeriesUid"
        :image-ids="imageIds"
        :image-index="imageIndex"

        @select="selectSeries"
        @scrub="scrubTo"
      >
        <span>{{ annotations.summaryText.value || sourceLabel }}</span>
        <button :disabled="!!current?.preview || annotations.busy.value" @click="header?.report()">{{ t('app.annotations.open') }}</button>
        <button v-if="annotations.loaded.value" @click="annotations.toggle">
          {{ annotations.visible.value ? t('app.annotations.hide') : t('app.annotations.show') }}
        </button>
      </ViewerSidebar>
      <section class="viewer">
        <ViewerToolRail
          v-if="imageIds.length && !current?.preview"
          data-tour="viewer-tools"
          :active-tool="activeTool"
          :sidebar="sidebar"
          :comparing="comparing"
          :selected-measurements="measurements.selected.value"
          :slice-measurements="measurements.onSlice.value"
          :total-measurements="measurements.total.value"
          @layout="sidebar = !sidebar"
          @compare="comparing = !comparing"
          @fullscreen="fullscreen"
          @update:active-tool="selectTool"
          @reset-camera="resetCamera"
          @delete-selected="measurements.deleteSelected"
          @delete-slice="measurements.deleteOnSlice"
          @delete-all="measurements.deleteAll"
        />

        <ViewerStage
          data-tour="viewer-stage"
          :patient="patient" :series="current"
          :active-tool="activeTool"
          :comparing="comparing"
          :image-ids="imageIds"
          :image-index="imageIndex"
          @ready="viewport = $event"
          @error="study.setProblem({ message: $event.message })"
          @update:image-index="imageIndex = $event"
          @drop-files="handleFiles"
        />
        <ViewerScrubber
          v-if="imageIds.length && !current?.preview"
          v-model:frame-rate="cine.frameRate.value"
          v-model:loop="cine.loop.value"
          data-tour="viewer-playback"
          :image-index="imageIndex"
          :max-index="maxIndex"
          :count="imageIds.length"
          :source-label="sourceLabel"
          :playing="cine.playing.value"
          :can-play="cine.canPlay.value"
          :preparing="cine.preparing.value"
          :prepared="cine.prepared.value"
          :buffering="cine.buffering.value"
          :percent="cine.percent.value"
          :status-text="cine.statusText.value"
          @update:image-index="scrubTo"
          @toggle-play="cine.toggle"
          @prepare="cine.prepare"
        />
      </section>
    </div>
    <ViewerModalities data-tour="viewer-types" :series="series" :active-series-uid="activeSeriesUid" @select="selectSeries" />
    <ViewerShortcutsDialog v-model:visible="helpVisible" />
  </div>
</template>

<style src="./viewer.css"></style>
