<template>
  <span class="soft-img" :class="[{ ready, err, dark, fill, priority }, wrapClass]">
    <img
      v-if="src"
      ref="imgRef"
      :src="src"
      :alt="alt"
      :loading="priority ? 'eager' : lazy ? 'lazy' : 'eager'"
      :fetchpriority="priority ? 'high' : undefined"
      decoding="async"
      :class="imgClass"
      @load="onLoad"
      @error="onError"
    />
    <span v-show="!ready && !err" class="ph" aria-hidden="true"></span>
  </span>
</template>

<script setup>
import { nextTick, onMounted, ref, watch } from 'vue'

const props = defineProps({
  src: { type: String, default: '' },
  alt: { type: String, default: '' },
  priority: { type: Boolean, default: false },
  lazy: { type: Boolean, default: true },
  dark: { type: Boolean, default: false },
  fill: { type: Boolean, default: false },
  imgClass: { type: String, default: '' },
  wrapClass: { type: String, default: '' },
})

const ready = ref(false)
const err = ref(false)
const imgRef = ref(null)

function onLoad() {
  ready.value = true
}
function onError() {
  err.value = true
  ready.value = false
}
function sync() {
  const img = imgRef.value
  if (!img || !props.src) {
    ready.value = false
    err.value = false
    return
  }
  if (!img.complete) return
  if (img.naturalWidth > 0) {
    ready.value = true
    err.value = false
    return
  }
  err.value = true
  ready.value = false
}

watch(() => props.src, async () => {
  ready.value = false
  err.value = false
  await nextTick()
  sync()
})

onMounted(sync)
</script>

<style scoped>
.soft-img { position: relative; display: block; overflow: hidden; background: var(--img-ph); }
.soft-img.dark { background: var(--img-ph); }
.soft-img.fill { width: 100%; height: 100%; }
.soft-img.fill img { width: 100%; height: 100%; object-fit: cover; display: block; }
.soft-img > img { opacity: 0; transition: opacity .22s ease; }
.soft-img.ready > img { opacity: 1; }
.soft-img.priority > img { opacity: 1; transition: none; }
.soft-img.err { background: var(--img-ph); }
.ph { position: absolute; inset: 0; z-index: 1; background: linear-gradient(110deg, var(--skel-a) 22%, var(--skel-b) 38%, var(--skel-a) 52%); background-size: 200% 100%; animation: soft-shimmer-3009b70e 1s linear infinite; pointer-events: none; }
.soft-img.dark .ph { background: linear-gradient(110deg, var(--skel-a) 22%, var(--skel-b) 38%, var(--skel-a) 52%); background-size: 200% 100%; }
.soft-img.priority .ph { animation: none; background: var(--img-ph); }
@keyframes soft-shimmer-3009b70e { to { background-position: -200% 0; } }
@media (prefers-reduced-motion: reduce) {
  .ph { animation: none; }
  .soft-img > img { transition: none; }
}
</style>
