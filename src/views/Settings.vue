<template>
  <div class="p acc-page">
    <van-nav-bar :title="t('settings')" left-arrow @click-left="$router.back()" />
    <section class="theme-card">
      <div class="theme-lab">
        <strong>{{ t('theme') }}</strong>
        <em>{{ isDark ? t('themeDark') : t('themeLight') }}</em>
      </div>
      <div class="theme-seg">
        <button type="button" :class="{ on: !isDark }" @click="setTheme('light')">{{ t('themeLight') }}</button>
        <button type="button" :class="{ on: isDark }" @click="setTheme('dark')">{{ t('themeDark') }}</button>
      </div>
    </section>
    <nav class="acc-menu list">
      <LangSwitch variant="row" persist class="lang-row-wrap" />
      <button v-for="item in menu" :key="item.to || item.key" type="button" class="menu-row" @click="act(item)">
        <span class="ico"><AppIcon :name="item.icon" :size="18" /></span>
        <span class="lab">{{ item.label }}</span>
        <em v-if="item.key === 'security' && profileReady && !hasPay" class="hint-tag">{{ t('payPasswordUnsetShort') }}</em>
        <span class="chev"></span>
      </button>
    </nav>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useUserStore } from '@/stores/user'
import { useTheme } from '@/theme'
import AppIcon from '@/components/AppIcon.vue'
import LangSwitch from '@/components/LangSwitch.vue'

const { t } = useI18n()
const router = useRouter()
const user = useUserStore()
const { isDark, setTheme } = useTheme()
const hasPay = computed(() => Number(user.profile?.has_pay_password) === 1)
const profileReady = computed(() => !user.token || !!user.profile)
const canWithdraw = computed(() => String(user.config.withdraw_enabled ?? '1') !== '0')
const menu = computed(() => {
  const items = [
    { key: 'profile', label: t('editProfile'), icon: 'profile', to: '/profile' },
    { key: 'notice', label: t('notice'), icon: 'notice', to: '/notices' },
  ]
  if (canWithdraw.value) items.push({ key: 'withdraw', label: t('withdraw'), icon: 'withdraw', to: '/withdraw' })
  items.push(
    { key: 'banks', label: t('banks'), icon: 'banks', to: '/banks' },
    { key: 'ledgers', label: t('ledgers'), icon: 'ledgers', to: '/ledgers' },
    { key: 'security', label: t('accountSecurity'), icon: 'security', to: '/security' },
    { key: 'logout', label: t('logout'), icon: 'logout', action: 'logout' },
  )
  return items
})

function act(item) {
  if (item.action === 'logout') {
    user.logout()
    router.replace('/login')
    return
  }
  if (item.to) router.push(item.to)
}

onMounted(() => {
  Promise.all([user.fetchProfile(), user.fetchConfig()])
})
</script>

<style scoped>
.theme-card { margin: 10px 12px 0; padding: 12px 14px; border-radius: 6px; background: var(--bg-elevated); box-shadow: 0 1px 3px #0000000f; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.theme-lab strong { display: block; font-size: 14px; color: var(--ink); }
.theme-lab em { font-style: normal; font-size: 12px; color: var(--muted); }
.theme-seg { display: flex; padding: 2px; border-radius: 6px; background: var(--bg-soft); border: 1px solid var(--line); }
.theme-seg button { border: 0; background: transparent; color: var(--muted); padding: 6px 12px; border-radius: 4px; font-size: 12px; cursor: pointer; }
.theme-seg button.on { background: var(--bg-elevated); color: var(--gold); font-weight: 650; box-shadow: 0 1px 2px #0000000f; }
.list { margin-top: 10px; }
.lang-row-wrap { display: block; width: 100%; background: var(--bg-elevated); border-bottom: 1px solid var(--line); }
.lang-row-wrap :deep(.trigger) { width: 100%; min-height: 52px; padding: 12px 16px; box-sizing: border-box; }
.hint-tag { font-style: normal; font-size: 11px; color: var(--gold); margin-right: 4px; }
.menu-row { width: 100%; display: flex; align-items: center; gap: 12px; padding: 14px; border: 0; border-bottom: 1px solid var(--line); background: transparent; color: inherit; text-align: left; cursor: pointer; font-size: 14px; }
.menu-row:last-child { border-bottom: 0; }
</style>
