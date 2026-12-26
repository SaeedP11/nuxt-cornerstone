<script setup lang="ts">
import { ref, computed } from 'vue'
import { useCornerstoneI18n } from '../composables/useCornerstoneI18n'
import { releaseFocus } from '../composables/useViewerShortcuts'
import { Button, Dialog, SelectButton } from 'primevue';

import type { ViewerPatient } from './patient'
defineProps<{
  patient?: ViewerPatient;
  hideSettings?: boolean;
  source: string;
  busy: boolean;
  hasImages: boolean;
  preview?: boolean;
  annotationsBusy: boolean;
  annotationsLoaded: boolean;
  annotationsVisible: boolean;
}>();

const emit = defineEmits<{
  urls: [urls: string[]];
  open: [files: File[]];
  openAnnotations: [file: File];
  toggleAnnotations: [];
  clear: [];
  showHelp: [];
}>();

const { t, locale, availableLocales } = useCornerstoneI18n();

// Endonyms: a language picker names each language in that language.
const LOCALE_LABELS: Record<string, string> = { en: 'English', fa: 'فارسی' };

const localeOptions = computed(() => availableLocales.value.map((code) => ({ code, label: LOCALE_LABELS[code] ?? code })));

function onPick() {
  const input = picker.value;
  if (!input?.files?.length) return;
  emit('open', Array.from(input.files));
  input.value = '';
}

// One report at a time, so the picker takes one file and the newest replaces
// whatever the last one drew.
function onPickAnnotations(event: { files: File | File[] }) {
  const file = Array.isArray(event.files) ? event.files[0] : event.files;
  if (file) emit('openAnnotations', file);
}

const settings = ref(false);
const pacs = ref(false);
const links = ref('');
const urls = computed(() => links.value.trim().split(/\s+/));
const valid = computed(() => urls.value.every((url) => /^https?:\/\//i.test(url) && URL.canParse(url)));
const picker = ref<HTMLInputElement>();
const reportPicker = ref<HTMLInputElement>();
defineExpose({
  open: () => picker.value?.click(),
  report: () => reportPicker.value?.click(),
});

function submit() {
  if (!valid.value) return;
  emit('urls', urls.value);
  links.value = '';
  pacs.value = false;
}
</script>

<template>
  <header class="study-header" @click="releaseFocus">
    <component
      :is="hideSettings ? 'div' : 'button'"
      v-if="!hideSettings || patient || source"
      class="patient" data-tour="viewer-patient"
      v-bind="hideSettings ? {} : { type: 'button', 'aria-label': t('app.settings'), onClick: () => settings = true }"
    >
      <i class="pi pi-user" />
      <template v-if="patient">
        <strong>{{ patient.name }}</strong>
        <span v-if="patient.code">{{ t('app.code') }}: {{ patient.code }}</span>
        <span v-if="patient.age != null">{{ t('app.age') }}: {{ patient.age }}</span>
        <span v-if="patient.sex">{{ t('app.sex') }}: {{ t(patient.sex === 'male' ? 'app.male' : 'app.female') }}</span>
      </template>
      <strong v-else>{{ source || t('app.settings') }}</strong>
    </component>
    <div class="study-actions">
      <button data-tour="viewer-pacs" class="action" :disabled="busy" @click="pacs = true"><i class="pi pi-server" />{{ t('app.pacs') }}</button>
      <button data-tour="viewer-upload" class="action" :disabled="busy" @click="picker?.click()"><i class="pi pi-upload" />{{ t('app.upload') }}</button>
    </div>
    <input ref="picker" hidden multiple type="file" @change="onPick" >
    <input
      ref="reportPicker"
      hidden
      type="file"
      accept="application/json,.json"
      @change="
        onPickAnnotations({ files: Array.from(reportPicker?.files ?? []) });
        if (reportPicker) reportPicker.value = '';
      "
    >
    <Dialog v-model:visible="pacs" modal dismissable-mask :header="t('app.pacs')">
      <form class="grid gap-3" @submit.prevent="submit">
        <label for="urls">{{ t('app.urls') }}</label>
        <textarea id="urls" v-model="links" dir="ltr" class="rounded border p-2" required placeholder="https://…/image.dcm" />
        <Button type="submit" :disabled="!valid" :label="t('app.load')" />
      </form>
    </Dialog>
    <Dialog v-if="!hideSettings" v-model:visible="settings" modal dismissable-mask :header="t('app.settings')">
      <div class="grid gap-3" @click="releaseFocus">
        <SelectButton
          v-model="locale"
          :options="localeOptions"
          option-label="label"
          option-value="code"
          :allow-empty="false"
          :aria-label="t('app.language')"
        />

        <Button
          v-if="hasImages && !preview"
          :label="t('app.annotations.open')"
          :loading="annotationsBusy"
          @click="
            settings = false;
            reportPicker?.click();
          "
        />
        <Button
          v-if="annotationsLoaded"
          :label="annotationsVisible ? t('app.annotations.hide') : t('app.annotations.show')"
          @click="emit('toggleAnnotations')"
        />
        <Button
          :label="t('app.clear')"
          severity="secondary"
          :disabled="!hasImages || busy"
          @click="
            settings = false;
            emit('clear');
          "
        />
        <Button
          :label="t('app.shortcuts.title')"
          text
          @click="
            settings = false;
            emit('showHelp');
          "
        />
      </div>
    </Dialog>
  </header>
</template>
