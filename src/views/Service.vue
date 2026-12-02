<template>
  <div class="service-page acc-page">
    <van-nav-bar :title="t('service')" left-arrow @click-left="$router.back()" />
    <div v-if="!ready" class="card boot" aria-busy="true">
      <i class="xy-skel badge"></i>
      <i class="xy-skel line title"></i>
      <i class="xy-skel line mid"></i>
      <i class="xy-skel btn"></i>
    </div>
    <div v-else class="card">
      <div class="badge" aria-hidden="true">
        <AppIcon name="service" :size="28" />
      </div>
      <h2>{{ t('serviceReady') }}</h2>
      <p v-if="hours" class="hours">{{ hours }}</p>
      <p v-else class="hours soft">{{ t('serviceHoursDefault') }}</p>
      <button v-if="href" class="cta" type="button" @click="open">{{ t('serviceOpen') }}</button>
      <p v-else class="muted">{{ t('serviceSoon') }}</p>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { showFailToast } from 'vant'
import { useUserStore } from '@/stores/user'
import AppIcon from '@/components/AppIcon.vue'

const { t } = useI18n()
const router = useRouter()
const user = useUserStore()
const ready = ref(Object.keys(user.config || {}).length > 0)
const enabled = computed(() => String(user.config.customer_service_enabled ?? '1') !== '0')
const raw = computed(() => (enabled.value ? String(user.config.customer_service_url || '').trim() : ''))
const hours = computed(() => (enabled.value && user.config.customer_service_hours) || '')

function normalize(value) {
  const text = value.trim()
  if (!text) return ''
  if (/^[a-z][a-z0-9+.-]*:/i.test(text)) return text
  if (text.startsWith('//')) return `https:${text}`
  return `https://${text}`
}

const href = computed(() => normalize(raw.value))

function open() {
  const link = href.value
  if (!link) {
    showFailToast(t('serviceSoon'))
    return
  }
  const anchor = document.createElement('a')
  anchor.href = link
  anchor.target = '_blank'
  anchor.rel = 'noopener noreferrer'
  anchor.style.display = 'none'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
}

onMounted(async () => {
  try {
    await user.fetchConfig(true)
    if (String(user.config.customer_service_enabled ?? '1') === '0') router.replace('/mine')
  } finally {
    ready.value = true
  }
})
</script>

<style scoped>
.card { margin: 10px 12px 0; padding: 28px 16px 22px; text-align: center; border-radius: 6px; background: var(--bg-elevated); box-shadow: 0 1px 3px #0000000f; }
.boot { display: grid; justify-items: center; gap: 12px; }
.boot .badge { width: 52px; height: 52px; border-radius: 6px; }
.boot .btn { width: 160px; }
.badge { width: 52px; height: 52px; margin: 0 auto 14px; border-radius: 6px; display: grid; place-items: center; color: var(--gold); background: var(--gold-soft); }
.badge :deep(.app-icon) { color: inherit; }
.card h2 { margin: 0; font-size: 16px; color: var(--ink); font-weight: 650; }
.hours { margin: 10px 0 0; font-size: 13px; color: var(--ink); }
.hours.soft { color: var(--muted); }
.muted { margin: 18px 0 0; color: var(--muted); font-size: 13px; }
.cta { display: inline-flex; align-items: center; justify-content: center; min-width: 160px; min-height: 44px; margin-top: 18px; padding: 0 20px; border-radius: 6px; color: #fff; font-size: 14px; font-weight: 600; background: var(--gold); border: 0; cursor: pointer; -webkit-tap-highlight-color: transparent; }
.cta:active { opacity: .9; }
</style>
