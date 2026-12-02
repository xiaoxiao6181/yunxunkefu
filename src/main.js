import { createApp } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import Vant from 'vant'
import 'vant/lib/index.css'
import App from './App.vue'
import router from './router'
import { api, apiBase } from './api'
import { applyVantLocale, i18n } from './i18n'
import { useUserStore } from './stores/user'
import { applyTheme } from './theme'
import './styles.css'

function hideBoot() {
  const boot = document.getElementById('xy-boot')
  if (!boot) return
  const app = document.getElementById('app')
  if (app && boot.contains(app)) document.body.appendChild(app)
  boot.classList.add('hide')
  window.setTimeout(() => boot.remove(), 320)
}

function whenIdle(fn, timeout = 2200) {
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(() => fn(), { timeout })
    return
  }
  window.setTimeout(fn, 600)
}

function preloadTabs() {
  import('./views/Companions.vue')
  import('./views/Videos.vue')
  import('./views/Mine.vue')
  import('./views/Discover.vue')
}

function warmCache() {
  api.regions()
  api.companionCategories()
  api.companionTags()
  api.videoCategories()
  api.marquees()
}

function preconnectConfig() {
  try {
    const cfg = window.__XY_CONFIG__ || {}
    const base = String(cfg.apiBase || '/api/v1').replace(/\/$/, '')
    const lang = localStorage.getItem('lang') || 'ja'
    if (/^https?:\/\//i.test(base)) {
      const origin = new URL(base).origin
      if (!document.querySelector(`link[rel="preconnect"][href="${origin}"]`)) {
        const link = document.createElement('link')
        link.rel = 'preconnect'
        link.href = origin
        link.crossOrigin = 'anonymous'
        document.head.appendChild(link)
      }
    }
    const url = `${base || apiBase()}/system/config?lang=${encodeURIComponent(lang)}`
    window.__XY_CFG_PROMISE__ = fetch(url, { credentials: 'same-origin' })
      .then((res) => (res.ok ? res.json() : null))
      .catch(() => null)
  } catch {
    /* ignore */
  }
}

preconnectConfig()
applyTheme()
applyVantLocale(String(i18n.global.locale.value))
document.documentElement.lang = String(i18n.global.locale.value)

const pinia = createPinia()
setActivePinia(pinia)
const app = createApp(App)
app.use(pinia).use(router).use(i18n).use(Vant)
const user = useUserStore(pinia)
user.fetchConfig()
if (user.token) user.fetchProfile().catch(() => {})
router.isReady().then(() => {
  whenIdle(() => {
    preloadTabs()
    warmCache()
  })
})
try {
  app.mount('#app')
} catch (err) {
  console.error('[xy] mount failed', err)
} finally {
  hideBoot()
}
