<script setup lang="ts">
import { tileStyle } from '../utils/demo'
const props = defineProps<{ demo: boolean, hasImages: boolean }>()
const canPreview = computed(() => preview.value?.[0] === 0 && (!props.hasImages || props.demo))
const emit = defineEmits<{ demo: [], open: [] }>()
const { t, isRtl } = useCornerstoneI18n()
const items = [
  [4, 'سونوگرافی', 'Ultrasound'], [5, 'رادیوگرافی (X-Ray)', 'X-Ray'], [0, 'MRI', 'MRI'],
  [6, 'اسکن CT', 'CT'], [7, 'فلوروسکوپی', 'Fluoroscopy'], [8, 'ماموگرافی', 'Mammography'],
  [9, 'آنژیوگرافی', 'Angiography'], [10, 'پزشکی هسته‌ای (PET)', 'PET'], [11, 'دندان و فک', 'Dental'],
  [12, 'چشم (OCT)', 'Ophthalmology'], [13, 'آندوسکوپی', 'Endoscopy'], [14, 'پاتولوژی', 'Pathology'],
] as const
const preview = shallowRef<typeof items[number]>()
const visible = ref(false)
</script>

<template>
  <section class="modalities">
    <h2>{{ t('app.modalities') }}</h2>
    <div class="cards">
      <button
        v-for="item in items"
        :key="item[0]"
        :class="{ featured: demo && item[0] === 0 }"
        @click="preview = item; visible = true"
      >
        <span class="atlas" :style="tileStyle(item[0])" />
        {{ item[isRtl ? 1 : 2] }}
      </button>
      <button @click="emit('open')">
        <span class="pi pi-ellipsis-h" />
        {{ t('app.more') }}
      </button>
    </div>
    <Dialog v-model:visible="visible" modal dismissable-mask :header="t('app.demo')">
      <template v-if="preview">
        <div class="atlas size-64" :style="tileStyle(preview[0])" />
        <p class="my-3">{{ preview[isRtl ? 1 : 2] }}</p>
        <button class="action" @click="visible = false; canPreview ? emit('demo') : emit('open')">
          {{ canPreview ? t('app.demo') : t('app.upload') }}
        </button>
      </template>
    </Dialog>
  </section>
</template>
