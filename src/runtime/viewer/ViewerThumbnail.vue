<script setup lang="ts">
import { ref, onBeforeUnmount, onMounted } from 'vue'
import { useCornerstone } from '../composables/useCornerstone'
const props = defineProps<{ imageId: string }>();
const { ensure } = useCornerstone();
const canvas = ref<HTMLCanvasElement>();
const failed = ref(false);

let observer: IntersectionObserver | undefined;

onMounted(() => {
  observer = new IntersectionObserver(async ([entry]) => {
    if (!entry?.isIntersecting) return;
    observer?.disconnect();
    try {
      const { core } = await ensure();
      if (canvas.value) {
        await core.utilities.loadImageToCanvas({ canvas: canvas.value, imageId: props.imageId, thumbnail: true });
      }
    } catch {
      failed.value = true;
    }
  });
  observer.observe(canvas.value!);
});
onBeforeUnmount(() => observer?.disconnect());
</script>

<template>
  <i v-if="failed" class="pi pi-image" />
  <canvas v-else ref="canvas" width="128" height="128" />
</template>
