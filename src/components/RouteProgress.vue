<template>
  <div class="route-progress" :class="{ on: visible }" aria-hidden="true">
    <span class="bar"></span>
  </div>
</template>

<script setup>
import { onBeforeUnmount, ref } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const visible = ref(false)
let showTimer = null
let hideTimer = null

function clearTimers() {
  if (showTimer) clearTimeout(showTimer)
  if (hideTimer) clearTimeout(hideTimer)
  showTimer = null
  hideTimer = null
}

router.beforeEach((to, from, next) => {
  if (!from.name) {
    next()
    return
  }
  clearTimers()
  showTimer = setTimeout(() => {
    visible.value = true
  }, 80)
  next()
})

router.afterEach(() => {
  if (showTimer) clearTimeout(showTimer)
  showTimer = null
  hideTimer = setTimeout(() => {
    visible.value = false
  }, 120)
})

onBeforeUnmount(clearTimers)
</script>

<style scoped>
.route-progress {
  position: fixed;
  top: 0;
  left: 50%;
  transform: translate(-50%);
  width: min(100vw, var(--app-max));
  height: 2px;
  z-index: 9998;
  pointer-events: none;
  opacity: 0;
  transition: opacity .18s ease;
}
.route-progress.on { opacity: 1; }
.bar {
  display: block;
  width: 36%;
  height: 100%;
  background: linear-gradient(90deg, transparent, var(--gold), transparent);
  animation: route-slide-73308c5c .9s ease-in-out infinite;
}
@media (prefers-reduced-motion: reduce) {
  .bar { animation: none; width: 100%; opacity: .65; }
}
</style>
