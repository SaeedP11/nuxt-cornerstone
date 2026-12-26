<script setup lang="ts">
import { ref, watch } from 'vue'

const props = defineProps<{ file: Blob }>()
const src = ref('')
watch(() => props.file, (file, _, cleanup) => {
  const url = URL.createObjectURL(file)
  src.value = url
  cleanup(() => URL.revokeObjectURL(url))
}, { immediate: true })
</script>

<template>
  <img :src="src" alt="" draggable="false">
</template>
