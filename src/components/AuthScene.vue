<template>
  <div class="auth-scene">
    <div class="banner" aria-hidden="true"></div>
    <div class="auth-body">
      <div class="top-bar">
        <LangSwitch variant="fab" />
      </div>
      <header v-if="showHero" class="hero">
        <div class="logo-wrap">
          <img v-if="logo" class="logo-img" :src="logo" alt="" />
          <BrandMark v-else size="lg" :ring="false" />
        </div>
        <h1 class="brand">{{ name }}</h1>
        <p class="sub">{{ t('brandSub') }}</p>
        <p class="tag">{{ t('authTagline') }}</p>
      </header>
      <div class="sheet">
        <div v-if="title" class="sheet-head">
          <h2>{{ title }}</h2>
          <p v-if="lead">{{ lead }}</p>
        </div>
        <slot />
      </div>
      <p class="foot">{{ t('authSafeHint') }}</p>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { media } from '@/api'
import { siteName } from '@/i18n'
import { useUserStore } from '@/stores/user'
import BrandMark from '@/components/BrandMark.vue'
import LangSwitch from '@/components/LangSwitch.vue'

defineProps({
  showHero: { type: Boolean, default: true },
  title: { type: String, default: '' },
  lead: { type: String, default: '' },
})

const { t, locale } = useI18n()
const user = useUserStore()
const name = computed(() => siteName(locale.value, user.config) || t('siteNameFallback'))
const logo = computed(() => media(user.config?.site_logo || '') || '')

onMounted(() => {
  user.fetchConfig()
})
</script>

<style scoped>
.auth-scene { position: relative; min-height: 100vh; min-height: 100dvh; background: #f7f2f4; isolation: isolate; }
html[data-theme=dark] .auth-scene { background: var(--bg-soft); }
.banner { position: absolute; left: 0; right: 0; top: 0; height: 180px; z-index: 0; pointer-events: none; background: linear-gradient(165deg, #f3d5e2, #f8e8ef 55%, #f7f2f4); }
html[data-theme=dark] .banner { background: linear-gradient(165deg, #3a2a32 0%, #2a2228 55%, var(--bg-soft) 100%); }
.auth-body { position: relative; z-index: 2; min-height: 100vh; min-height: 100dvh; display: flex; flex-direction: column; padding: max(16px, env(safe-area-inset-top, 0px)) 16px max(18px, calc(12px + var(--safe-bottom, 0px))); box-sizing: border-box; }
.top-bar { position: relative; height: 40px; margin-bottom: 8px; }
.top-bar :deep(.lang-switch.fab) { position: absolute; top: 0; right: 0; z-index: 3; }
.hero { text-align: center; margin: 0 0 14px; color: var(--ink); }
.logo-wrap { width: 64px; height: 64px; margin: 0 auto 10px; border-radius: 14px; overflow: hidden; background: #fff; border: 1px solid rgba(255, 255, 255, .7); box-shadow: 0 6px 16px #c9a86a29; display: grid; place-items: center; }
html[data-theme=dark] .logo-wrap { background: var(--bg-elevated); border-color: var(--line); }
.logo-img { width: 100%; height: 100%; object-fit: cover; display: block; }
.brand { margin: 0; font-size: 24px; font-weight: 700; letter-spacing: .03em; line-height: 1.2; color: #3a2a32; }
html[data-theme=dark] .brand { color: var(--ink); }
.sub { margin: 6px 0 0; font-size: 11px; letter-spacing: .12em; color: var(--gold); font-weight: 600; }
.tag { margin: 8px auto 0; max-width: 16em; font-size: 13px; line-height: 1.5; color: #7a6670; }
html[data-theme=dark] .tag { color: var(--muted); }
.sheet { position: relative; z-index: 3; width: 100%; max-width: 400px; margin: 0 auto; padding: 18px 16px 16px; border-radius: 14px; background: #fff; border: 1px solid rgba(201, 168, 106, .14); box-shadow: 0 10px 28px #3a2a3214; pointer-events: auto; }
html[data-theme=dark] .sheet { background: var(--bg-elevated); }
.sheet-head { margin-bottom: 14px; }
.sheet-head h2 { margin: 0; font-size: 18px; font-weight: 700; color: var(--ink); }
.sheet-head p { margin: 6px 0 0; font-size: 12px; line-height: 1.5; color: var(--muted); }
.foot { margin: 16px auto 0; max-width: 400px; text-align: center; font-size: 11px; color: var(--muted); line-height: 1.5; }
@media (max-height: 680px) {
  .sub, .tag { display: none; }
  .logo-wrap { width: 52px; height: 52px; }
  .brand { font-size: 20px; }
  .banner { height: 120px; }
}
</style>
