<script setup lang="ts">
const viewer = ref<{ openUrls: (urls: string[]) => Promise<void> }>()
const route = useRoute()
const failure = ref(false)

watch(viewer, async (instance) => {
  if (!import.meta.dev || !instance || route.query.samples === undefined) return
  try {
    const entries = await $fetch<{ name: string }[]>('/samples/manifest.json')
    if (!entries.length) throw new Error('Empty manifest')
    await instance.openUrls(entries.map(entry => `/samples/${entry.name}`))
  }
  catch {
    failure.value = true
  }
})
</script>

<template>
  <div>
    <p v-if="failure" role="alert">Run pnpm samples to download the local DICOM examples.</p>
    <CornerstoneViewer ref="viewer" />
  </div>
</template>
