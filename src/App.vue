<template>
  <div v-if="maint" class="maint">
    <img v-if="logo" class="maint-logo" :src="logo" alt="" />
    <strong>{{ site }}</strong>
    <p>{{ maintMsg }}</p>
  </div>
  <template v-else>
    <RouteProgress />
    <PopupHost v-if="!authPage" placement="app" />
    <router-view />
  </template>
</template>

<script setup>
import { computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { media } from '@/api'
import { siteName } from '@/i18n'
import { useUserStore } from '@/stores/user'
import PopupHost from '@/components/PopupHost.vue'
import RouteProgress from '@/components/RouteProgress.vue'

const { locale, t } = useI18n()
const route = useRoute()
const user = useUserStore()

const authPage = computed(() => {
  const path = route.path || ''
  return path === '/login' || path === '/register' || path.startsWith('/login') || path.startsWith('/register')
})
const maint = computed(() => String(user.config.maintenance_enabled ?? '0') === '1')
const maintMsg = computed(() => user.config.maintenance_msg || t('maintenanceDefault'))
const site = computed(() => siteName(locale.value, user.config) || t('siteNameFallback'))
const logo = computed(() => media(user.config?.site_logo || ''))

function setBrandLink(rel, href, type) {
  let link = document.head.querySelector(`link[data-site-brand="${rel}"]`)
  if (!href) {
    link?.remove()
    return
  }
  if (!link) {
    link = document.createElement('link')
    link.setAttribute('data-site-brand', rel)
    document.head.appendChild(link)
  }
  link.rel = rel
  if (type) link.type = type
  else link.removeAttribute('type')
  link.href = href
}

function applyBrand() {
  const title = site.value
  if (title) document.title = title
  const href = logo.value
  if (href) {
    const lower = href.toLowerCase()
    const type = lower.includes('.svg')
      ? 'image/svg+xml'
      : lower.includes('.png')
        ? 'image/png'
        : lower.includes('.ico')
          ? 'image/x-icon'
          : lower.includes('.webp')
            ? 'image/webp'
            : undefined
    setBrandLink('icon', href, type)
    setBrandLink('shortcut icon', href, type)
    setBrandLink('apple-touch-icon', href, type)
  } else {
    setBrandLink('icon', '')
    setBrandLink('shortcut icon', '')
    setBrandLink('apple-touch-icon', '')
  }
}

watch([site, logo], () => {
  applyBrand()
  const href = logo.value
  if (!href || typeof document === 'undefined') return
  let link = document.head.querySelector('link[data-xy-logo]')
  if (!link) {
    link = document.createElement('link')
    link.rel = 'preload'
    link.as = 'image'
    link.setAttribute('data-xy-logo', '1')
    document.head.appendChild(link)
  }
  if (link.href !== href) link.href = href
}, { immediate: true })

onMounted(() => {
  user.fetchConfig().finally(() => applyBrand())
  if (user.token) user.fetchProfile()
})
</script>

<style scoped>
.maint {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 32px 24px;
  text-align: center;
  gap: 12px;
  background: var(--bg);
  color: var(--ink);
}
.maint-logo {
  width: 64px;
  height: 64px;
  border-radius: 16px;
  object-fit: cover;
  box-shadow: var(--shadow);
  border: 1px solid var(--line-strong);
}
.maint strong { font-size: 22px; letter-spacing: .08em; }
.maint p { color: var(--muted); line-height: 1.7; max-width: 320px; }
</style>
