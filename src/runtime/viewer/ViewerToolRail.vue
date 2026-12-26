<script setup lang="ts">
import { ref, computed } from 'vue'
import { useCornerstoneI18n } from '../composables/useCornerstoneI18n'
import { releaseFocus } from '../composables/useViewerShortcuts'
import { Button, Dialog } from 'primevue';

import { type ToolSpec, CORNERSTONE_TOOLS as TOOLS } from './tools';

const props = defineProps<{
  activeTool: string;
  comparing: boolean;
  sidebar: boolean;
  /** Measurements the reader has selected, on any image. */
  selectedMeasurements: number;
  /** Measurements on the image on screen. */
  sliceMeasurements: number;
  /** Measurements on the whole series. */
  totalMeasurements: number;
}>();

const emit = defineEmits<{
  'update:activeTool': [className: string];
  resetCamera: [];
  fullscreen: [];
  compare: [];
  layout: [];
  deleteSelected: [];
  deleteSlice: [];
  deleteAll: [];
}>();

const { t } = useCornerstoneI18n();

const tooltipSide = 'bottom';
const primary = ['WindowLevelTool', 'PanTool', 'ZoomTool', 'RectangleROITool', 'ArrowAnnotateTool', 'AngleTool', 'LengthTool'].map(
  (name) => TOOLS.find((tool) => tool.className === name)!,
);
const extra = TOOLS.filter((tool) => !primary.includes(tool));
const menu = ref(false);

function tooltipFor(tool: ToolSpec): string {
  return `${t(tool.key)} (${tool.shortcut.toUpperCase()})`;
}

/**
 * Deleting one measurement is what a reader reaches for first, so it is the
 * button nearest the tools — but it can only appear once there is a selection,
 * which is a thing the reader has to have done deliberately. The hint below
 * the tools is therefore what stands in for it the rest of the time: without
 * it, nothing on screen says that a measurement can be clicked at all.
 */
const canDeleteSelected = computed(() => props.selectedMeasurements > 0);

/**
 * Clearing one image is offered only when that image has more than the whole
 * series does — otherwise the two buttons would do the same thing, and the
 * narrower one would be the one that did not say so.
 */
const canClearSlice = computed(() => props.sliceMeasurements > 0 && props.sliceMeasurements < props.totalMeasurements);

/**
 * Deleting every measurement is the one action here that cannot be taken back
 * and that can destroy work the reader did not have in view, so it asks first.
 * Clearing the image on screen does not: what it removes is visible, and it is
 * one drawing gesture to put back.
 */
const confirming = ref(false);

function confirmAll() {
  confirming.value = false;
  emit('deleteAll');
}
</script>

<template>
  <nav class="tool-row" :aria-label="t('app.tools.heading')" @click="releaseFocus">
    <button @click="emit('fullscreen')">
      <i class="pi pi-arrow-up-right-and-arrow-down-left-from-center" />{{ t('app.full') }}
    </button>
    <button @click="emit('resetCamera')"><i class="pi pi-replay" />{{ t('app.reset') }}</button>
    <button
      v-for="tool in primary"
      :key="tool.className"
      :data-tour="tool.className === 'LengthTool' ? 'viewer-measure' : undefined"
      :title="tooltipFor(tool)"
      :aria-pressed="activeTool === tool.className"
      @click="emit('update:activeTool', tool.className)"
    >
      <i v-if="tool.icon === 'pi pi-sun' || tool.icon === 'pi pi-search'" :class="tool.icon" />
      <svg
        v-else
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.6"
        stroke-linejoin="round"
        stroke-linecap="round"
      >
        <path v-if="tool.icon === 'angle'" d="M3 21 9 2l2 9 10 10H3 M7 12q5 1 7 9" />
        <path v-else-if="tool.icon === 'text'" d="M4 6V3h16v3 M12 3v18m-4 0h8" />
        <path v-else-if="tool.className === 'LengthTool'" d="m2 16 14-14 6 6L8 22z M6 12l3 3m0-6 2 2m1-5 3 3" />
        <rect v-else-if="tool.className === 'RectangleROITool'" x="2" y="2" width="20" height="20" rx="3" stroke-dasharray="3 2" />
        <path
          v-else-if="tool.className === 'PanTool'"
          d="M6 13V6a1.6 1.6 0 0 1 3.2 0v5-8a1.6 1.6 0 0 1 3.2 0v8-6a1.6 1.6 0 0 1 3.2 0v6-4a1.6 1.6 0 0 1 3.2 0v8a7 7 0 0 1-12 5l-5-7q0-3 3-1l2 2"
        />
      </svg>
      {{ tool.className === 'RectangleROITool' ? 'ROI' : t(tool.key) }}
    </button>
    <button data-tour="viewer-compare" class="wide" :aria-pressed="comparing" @click="emit('compare')"><i class="pi pi-pause" />{{ t('app.compare') }}</button>
    <button data-tour="viewer-layout" class="wide" @click="menu = true"><i class="pi pi-th-large" />{{ t('app.layout') }}</button>
    <Dialog v-model:visible="menu" modal dismissable-mask :header="t('app.layout')">
      <div class="grid gap-3">
        <Button
          :label="sidebar ? t('app.sidebar.collapse') : t('app.sidebar.expand')"
          @click="
            menu = false;
            emit('layout');
          "
        />
        <Button
          v-for="tool in extra"
          :key="tool.className"
          :label="tooltipFor(tool)"
          :icon="tool.icon"
          severity="secondary"
          @click="
            menu = false;
            emit('update:activeTool', tool.className);
          "
        />
      </div>
    </Dialog>

    <template v-if="totalMeasurements > 0">
      <Button
        v-if="canDeleteSelected"
        v-tooltip="{
          value: `${t('app.measurements.deleteSelected', { count: selectedMeasurements })} (Delete)`,
          position: tooltipSide,
        }"
        icon="pi pi-times-circle"
        severity="danger"
        text
        rounded
        :aria-label="t('app.measurements.deleteSelected', { count: selectedMeasurements })"
        @click="emit('deleteSelected')"
      />

      <!--
        How to get a selection in the first place. It is an icon rather than a
        button because there is nothing to press: it explains the gesture that
        makes the button above it appear, and it steps aside once the reader
        has made one.
      -->
      <i
        v-else
        v-tooltip="{ value: t('app.measurements.selectHint'), position: tooltipSide }"
        role="note"
        tabindex="0"
        class="pi pi-info-circle py-2 text-[var(--p-text-muted-color)]"
        :aria-label="t('app.measurements.selectHint')"
      />

      <Button
        v-if="canClearSlice"
        v-tooltip="{
          value: t('app.measurements.clearSlice', { count: sliceMeasurements }),
          position: tooltipSide,
        }"
        icon="pi pi-eraser"
        severity="secondary"
        text
        rounded
        :aria-label="t('app.measurements.clearSlice', { count: sliceMeasurements })"
        @click="emit('deleteSlice')"
      />

      <Button
        v-tooltip="{
          value: t('app.measurements.clearAll', { count: totalMeasurements }),
          position: tooltipSide,
        }"
        icon="pi pi-trash"
        severity="danger"
        text
        rounded
        :aria-label="t('app.measurements.clearAll', { count: totalMeasurements })"
        @click="confirming = true"
      />
    </template>

    <Dialog
      v-model:visible="confirming"
      modal
      dismissable-mask
      :header="t('app.measurements.confirmTitle')"
      :style="{ width: '24rem' }"
    >
      <p class="m-0 text-sm text-[var(--p-text-muted-color)]">
        {{ t('app.measurements.confirmBody', { count: totalMeasurements }) }}
      </p>

      <template #footer>
        <Button :label="t('app.measurements.cancel')" severity="secondary" text @click="confirming = false" />
        <Button :label="t('app.measurements.confirmDelete')" icon="pi pi-trash" severity="danger" @click="confirmAll" />
      </template>
    </Dialog>
  </nav>
</template>
