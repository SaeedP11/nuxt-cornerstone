<script setup lang="ts">
import { frameLabel } from '../i18n/series'
import { ref, computed } from 'vue'
import { useCornerstoneI18n } from '../composables/useCornerstoneI18n'
import { releaseFocus } from '../composables/useViewerShortcuts'
import { FRAME_RATES } from '../composables/useStackCine'
import { Button, Dialog, ProgressBar, Select } from 'primevue';

const props = defineProps<{
  imageIndex: number;
  maxIndex: number;
  count: number;
  sourceLabel: string;
  /** Cine is playing. */
  playing: boolean;
  /** False for a single image: one picture is not a film. */
  canPlay: boolean;
  /** True while the stack is being decoded into the cache. */
  preparing: boolean;
  /** True once the whole stack is in the cache. */
  prepared: boolean;
  /** True while too little of the stack is decoded to play it yet. */
  buffering: boolean;
  /** How far preparation has got, 0..100. */
  percent: number;
  /** How preparation is going, or `null` when there is nothing to say. */
  statusText: string | null;
}>();

const emit = defineEmits<{
  'update:imageIndex': [index: number];
  togglePlay: [];
  prepare: [];
}>();

const frameRate = defineModel<number>('frameRate', { required: true });
const loop = defineModel<boolean>('loop', { required: true });

const { t, dir } = useCornerstoneI18n();

// Slider is v-model-only, so the prop is bridged rather than bound directly.
const index = computed({
  get: () => props.imageIndex,
  set: (value) => emit('update:imageIndex', value),
});

// The shortcut belongs on the tooltip, since that is where it is discovered —
// but not while the button is waiting, when the key does nothing either.
const playTooltip = computed(() => {
  if (props.buffering) return t('app.cine.buffering');
  if (props.playing) return t('app.cine.pause');
  return `${t('app.cine.play')} (Space)`;
});

// Rates are numbers, so their labels are built through the formatter and carry
// the locale's digits — 24 fps reads as ۲۴ in Farsi.
const frameRateOptions = computed(() => FRAME_RATES.map((value) => ({ value, label: t('app.cine.fps', { count: value }) })));
const settings = ref(false);
</script>

<template>
  <footer class="transport" dir="ltr" @click="releaseFocus">
    <button :disabled="!index" :aria-label="t('app.previous')" @click="index--"><i class="pi pi-chevron-left" /></button>
    <span>{{ frameLabel(index, count) }}</span>
    <button :disabled="index >= maxIndex" :aria-label="t('app.next')" @click="index++"><i class="pi pi-chevron-right" /></button>
    <input
      v-model.number="index"
      type="range"
      min="0"
      :max="maxIndex"
      :disabled="!canPlay"
      :aria-label="t('app.shortcuts.slice')"
      :style="{ '--position': (index / (maxIndex || 1)) * 100 + '%' }"
    >
    <button
      :disabled="!canPlay || (buffering && !playing)"
      :title="playTooltip"
      :aria-label="playTooltip"
      @click="emit('togglePlay')"
    >
      <i :class="playing ? 'pi pi-pause' : buffering ? 'pi pi-spin pi-spinner' : 'pi pi-play'" />
    </button>
    <button data-tour="viewer-cine" :aria-label="t('app.settings')" @click="settings = true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
        <path d="M2 8 12 2l10 6-10 6zM2 12l10 6 10-6M2 16l10 6 10-6" />
      </svg>
    </button>
    <Dialog v-model:visible="settings" modal dismissable-mask :header="t('app.settings')">
      <div class="grid max-w-xs gap-3" :dir="dir">
        {{ sourceLabel }}
        <Select
          v-model="frameRate"
          :options="frameRateOptions"
          option-label="label"
          option-value="value"
          :aria-label="t('app.cine.frameRate')"
        />
        <Button
          icon="pi pi-replay"
          :severity="loop ? 'primary' : 'secondary'"
          :label="t('app.cine.loop')"
          :aria-pressed="loop"
          @click="loop = !loop"
        />
        <ProgressBar v-if="preparing" :value="percent" />
        <Button v-else-if="!prepared && canPlay" :label="t('app.cine.prepare')" @click="emit('prepare')" />
        {{ statusText }}
      </div>
    </Dialog>
  </footer>
</template>
