<template>
  <div class="page tab-shell">
    <MarqueeBar placement="tabs" />
    <PopupHost placement="tabs" />
    <router-view />
    <nav class="app-tabbar" :aria-label="t('home')">
      <router-link v-for="item in tabs" :key="item.to" :to="item.to" replace class="tab" :class="{ on: active(item.to) }">
        <AppIcon :name="item.icon" :active="active(item.to)" :size="22" />
        <span class="lab">{{ item.label }}</span>
      </router-link>
    </nav>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import AppIcon from '@/components/AppIcon.vue'
import MarqueeBar from '@/components/MarqueeBar.vue'
import PopupHost from '@/components/PopupHost.vue'

const { t } = useI18n()
const route = useRoute()
const tabs = computed(() => [
  { to: '/home', icon: 'home', label: t('home') },
  { to: '/companions', icon: 'companions', label: t('companions') },
  { to: '/videos', icon: 'videos', label: t('videos') },
  { to: '/discover', icon: 'discover', label: t('discover') },
  { to: '/mine', icon: 'mine', label: t('mine') },
])

function active(path) {
  return route.path === path || route.path.startsWith(path + '/')
}
</script>

<style scoped>
.tab-shell { background: transparent; }
.app-tabbar { position: fixed; left: 50%; bottom: 0; transform: translate(-50%); width: 100%; max-width: var(--app-max); height: calc(var(--tabbar-h) + var(--safe-bottom)); padding: 6px 4px var(--safe-bottom); box-sizing: border-box; display: flex; align-items: flex-start; justify-content: space-around; background: var(--tabbar-bg); -webkit-backdrop-filter: blur(16px); backdrop-filter: blur(16px); border-top: 1px solid var(--line); box-shadow: 0 -4px 18px #0000000f; z-index: 200; }
.tab { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; justify-content: flex-start; gap: 2px; padding: 2px 0 0; text-decoration: none; color: var(--muted); position: relative; -webkit-tap-highlight-color: transparent; }
.tab.on { color: var(--gold); }
.tab.on:before { content: ""; position: absolute; top: 0; left: 50%; transform: translate(-50%); width: 16px; height: 2px; border-radius: 999px; background: var(--gold); opacity: .9; }
.lab { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 10px; line-height: 1.2; font-weight: 500; }
.tab.on .lab { font-weight: 650; }
</style>
