<template>
  <div v-if="visible" class="mq" :class="placement" role="marquee" :aria-label="t('marqueeAria')">
    <button class="horn" type="button" @click="goNotices">
      <AppIcon name="volume" :size="16" />
    </button>
    <div ref="maskRef" class="mask">
      <div
        class="track"
        :class="{ rolling, paused, static: !rolling }"
        :style="trackStyle"
        @mouseenter="paused = true"
        @mouseleave="paused = false"
        @touchstart.passive="paused = true"
        @touchend.passive="paused = false"
      >
        <div ref="seqRef" class="seq">
          <button v-for="item in lines" :key="'a' + item.id" class="seg" type="button" @click="openItem(item)">{{ textOf(item) }}</button>
        </div>
        <div v-if="rolling" class="seq" aria-hidden="true">
          <span v-for="item in lines" :key="'b' + item.id" class="seg">{{ textOf(item) }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { api } from '@/api'
import { pickField } from '@/i18n'
import AppIcon from '@/components/AppIcon.vue'

const props = defineProps({
  placement: { type: String, default: 'tabs' },
})

const { t, locale } = useI18n()
const router = useRouter()
const enabled = ref(0)
const speed = ref(70)
const scope = ref('tabs')
const list = ref([])
const paused = ref(false)
const rolling = ref(false)
const duration = ref(12)
const maskRef = ref(null)
const seqRef = ref(null)
let observer = null

const lines = computed(() => list.value.filter((item) => textOf(item)))
const visible = computed(() => enabled.value === 1 && lines.value.length > 0 && scope.value === props.placement)
const trackStyle = computed(() => (rolling.value ? { animationDuration: duration.value + 's' } : {}))

function textOf(item) {
  return pickField(locale.value, item, 'content').replace(/\s+/g, ' ').trim()
}

function goNotices() {
  router.push('/notices')
}

function openItem(item) {
  const link = String(item?.link || '').trim()
  if (!link) {
    goNotices()
    return
  }
  if (/^https?:\/\//i.test(link)) {
    window.open(link, '_blank', 'noopener,noreferrer')
    return
  }
  router.push(link.startsWith('/') ? link : `/${link}`)
}

function measure() {
  const seq = seqRef.value
  const mask = maskRef.value
  if (!seq || !mask || lines.value.length === 0) {
    rolling.value = false
    return
  }
  const width = seq.scrollWidth
  const shouldRoll = lines.value.length > 1 || width > mask.clientWidth + 4
  rolling.value = shouldRoll
  const pace = Math.max(20, Number(speed.value) || 70)
  duration.value = Math.max(6, Math.round((width / pace) * 10) / 10)
}

async function load() {
  try {
    const data = (await api.marquees()).data || {}
    enabled.value = Number(data.enabled || 0)
    speed.value = Number(data.speed || 70)
    scope.value = data.scope === 'home' ? 'home' : 'tabs'
    list.value = Array.isArray(data.list) ? data.list : []
    await nextTick()
    measure()
  } catch {
    enabled.value = 0
    list.value = []
  }
}

onMounted(async () => {
  await load()
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(() => measure())
    if (maskRef.value) observer.observe(maskRef.value)
  }
})

onUnmounted(() => {
  observer?.disconnect()
})

watch(locale, async () => {
  await nextTick()
  measure()
})

watch(visible, async (show) => {
  if (!show) return
  await nextTick()
  measure()
  if (observer && maskRef.value) observer.observe(maskRef.value)
})
</script>

<style scoped>
.mq { display: flex; align-items: center; gap: 8px; min-height: 40px; padding: 8px 10px; overflow: hidden; background: var(--chip-bg); border: 1px solid var(--line-strong); box-shadow: var(--shadow); }
.mq.home { border-radius: 10px; margin: 12px 14px 0; }
.mq.tabs { margin: 8px 12px 0; border-radius: 10px; }
.horn { flex: none; width: 24px; height: 24px; border: 0; border-radius: 6px; background: var(--gold-soft); color: var(--gold); display: flex; align-items: center; justify-content: center; padding: 0; }
.mask { flex: 1; overflow: hidden; min-width: 0; height: 24px; display: flex; align-items: center; }
.track { display: flex; width: max-content; align-items: center; height: 24px; }
.track.static { width: 100%; justify-content: center; }
.track.static .seq { justify-content: center; width: 100%; }
.track.static .seg { padding: 0; text-align: center; }
.track.rolling { animation: mq-roll-c0adb666 linear infinite; }
.track.paused { animation-play-state: paused; }
.seq { display: flex; align-items: center; height: 24px; }
.seg { display: inline-flex; align-items: center; justify-content: center; white-space: nowrap; border: 0; background: transparent; color: var(--ink); font-size: 12px; font-family: inherit; letter-spacing: .02em; padding: 0 22px 0 0; margin: 0; line-height: 1; height: 24px; }
.seg + .seg:before, .seq + .seq .seg:first-child:before { content: "·"; display: inline-flex; align-items: center; height: 24px; margin-right: 22px; color: var(--gold); opacity: .8; font-size: 12px; line-height: 1; }
@keyframes mq-roll-c0adb666 { 0% { transform: translate(0); } to { transform: translate(-50%); } }
@media (prefers-reduced-motion: reduce) {
  .track.rolling { animation: none; }
}
</style>
