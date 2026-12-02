<template>
  <van-popup
    v-model:show="open"
    round
    :close-on-click-overlay="!forceRead"
    :style="{ width: '86%', maxWidth: '360px', padding: 0, overflow: 'hidden' }"
    @closed="onClosed"
  >
    <div v-if="current" class="pop">
      <img v-if="image" class="cover" :src="image" alt="" />
      <div class="body">
        <h3 v-if="title">{{ title }}</h3>
        <p v-if="content">{{ content }}</p>
        <div class="acts">
          <button v-if="linkLabel" class="btn primary" type="button" @click="openLink">{{ linkLabel }}</button>
          <button class="btn ghost" type="button" @click="dismiss('close')">{{ t('popupGotIt') }}</button>
          <button v-if="canSkipToday" class="skip" type="button" @click="dismiss('today')">{{ t('popupTodaySkip') }}</button>
        </div>
      </div>
    </div>
  </van-popup>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { api, media, memoClear } from '@/api'
import { pickField } from '@/i18n'
import { useUserStore } from '@/stores/user'

const props = defineProps({
  placement: { type: String, default: 'app' },
})

const { t, locale } = useI18n()
const route = useRoute()
const router = useRouter()
const user = useUserStore()

const enabled = ref(0)
const maxPerVisit = ref(1)
const queue = ref([])
const shown = ref(0)
const open = ref(false)
const current = ref(null)
const loaded = ref(false)
let marked = false

function isAuth(path = route.path) {
  const value = String(path || '')
  const name = String(route.name || '')
  return value === '/login' || value === '/register' || value.startsWith('/login') || value.startsWith('/register') || name === 'login' || name === 'register'
}

const forceRead = computed(() => Number(current.value?.force_read) === 1)
const title = computed(() => (current.value ? pickField(locale.value, current.value, 'title').trim() : ''))
const content = computed(() => (current.value ? pickField(locale.value, current.value, 'content').trim() : ''))
const buttonText = computed(() => (current.value ? pickField(locale.value, current.value, 'btn_text').trim() : ''))
const image = computed(() => media(current.value?.image || ''))
const linkLabel = computed(() => {
  if (!current.value || !String(current.value.link || '').trim()) return ''
  return buttonText.value || t('popupGotIt')
})
const canSkipToday = computed(() => {
  if (!current.value || Number(current.value.show_today_skip) !== 1) return false
  const frequency = String(current.value.frequency || '')
  return frequency === 'every' || frequency === 'daily'
})

function storageKey(item) {
  const id = Number(item?.id || 0)
  const stamp = String(item?.updated_at || '').replace(/\s+/g, '_')
  return `xy_popup:${id}:${stamp}`
}

function today() {
  const date = new Date()
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function seen(item) {
  const key = storageKey(item)
  const frequency = String(item.frequency || 'daily')
  if (frequency === 'every') {
    try {
      const value = localStorage.getItem(key)
      if (value && value.startsWith('day:') && value.slice(4) === today()) return true
    } catch {
      /* ignore */
    }
    return false
  }
  if (frequency === 'session') {
    try {
      return sessionStorage.getItem(key) === '1'
    } catch {
      return false
    }
  }
  try {
    const value = localStorage.getItem(key)
    if (!value) return false
    if (frequency === 'once') return value === '1' || value.startsWith('day:')
    if (frequency === 'daily') return value.startsWith('day:') && value.slice(4) === today()
  } catch {
    /* ignore */
  }
  return false
}

function remember(item, reason) {
  const key = storageKey(item)
  const frequency = String(item.frequency || 'daily')
  try {
    if (reason === 'today' || frequency === 'daily') {
      localStorage.setItem(key, `day:${today()}`)
      return
    }
    if (frequency === 'once') {
      localStorage.setItem(key, '1')
      return
    }
    if (frequency === 'session') sessionStorage.setItem(key, '1')
  } catch {
    /* ignore */
  }
}

function showNext() {
  if (isAuth()) {
    open.value = false
    return
  }
  if (shown.value >= maxPerVisit.value) {
    current.value = null
    open.value = false
    return
  }
  while (queue.value.length) {
    const item = queue.value.shift()
    if (item && !seen(item)) {
      current.value = item
      shown.value += 1
      open.value = true
      return
    }
  }
  current.value = null
  open.value = false
}

function dismiss(reason) {
  if (current.value && !marked) {
    remember(current.value, reason)
    marked = true
  }
  open.value = false
}

function onClosed() {
  if (current.value && !marked) remember(current.value, 'close')
  marked = false
  current.value = null
  showNext()
}

function openLink() {
  const item = current.value
  if (!item) return
  const link = String(item.link || '').trim()
  dismiss('close')
  if (!link) return
  if (/^https?:\/\//i.test(link)) {
    window.open(link, '_blank', 'noopener,noreferrer')
    return
  }
  router.push(link.startsWith('/') ? link : `/${link}`)
}

async function load() {
  try {
    const data = (await api.popups()).data || {}
    enabled.value = Number(data.enabled ?? 0)
    maxPerVisit.value = Math.min(3, Math.max(1, Number(data.max_per_visit ?? 1)))
    const list = Array.isArray(data.list) ? data.list : []
    queue.value = list.filter((item) => String(item.scope || 'app') === props.placement)
    shown.value = 0
    loaded.value = true
    if (enabled.value === 1 && !isAuth()) showNext()
  } catch {
    loaded.value = true
  }
}

onMounted(load)

watch(() => route.path, (path) => {
  if (isAuth(path)) {
    open.value = false
    return
  }
  if (loaded.value && enabled.value === 1 && !open.value && !current.value && queue.value.length) showNext()
})

watch(() => user.token, () => {
  if (!loaded.value) return
  memoClear('popups')
  queue.value = []
  shown.value = 0
  open.value = false
  current.value = null
  load()
})
</script>

<style scoped>
.pop { background: var(--bg-elevated); color: var(--ink); }
.cover { display: block; width: 100%; max-height: 180px; object-fit: cover; }
.body { padding: 18px 16px 16px; }
h3 { margin: 0; font-size: 16px; font-weight: 650; line-height: 1.35; color: var(--ink); }
p { margin: 10px 0 0; font-size: 13px; line-height: 1.7; color: var(--muted); white-space: pre-wrap; max-height: 180px; overflow: auto; }
.acts { margin-top: 16px; display: flex; flex-direction: column; gap: 8px; }
.btn { border: 0; border-radius: 6px; padding: 11px 14px; font-size: 14px; font-weight: 600; cursor: pointer; }
.btn.primary { background: var(--gold); color: #fff; }
.btn.ghost { background: transparent; color: var(--ink); border: 1px solid var(--line); }
.skip { border: 0; background: transparent; color: var(--muted); font-size: 12px; padding: 4px; cursor: pointer; }
</style>
