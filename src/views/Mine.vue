<template>
  <div class="mine">
    <header class="head">
      <button type="button" class="user" @click="$router.push('/profile')">
        <span class="avatar">
          <img v-if="avatar" :src="avatar" alt="" />
          <span v-else-if="letter" class="letter">{{ letter }}</span>
          <i v-else-if="pending" class="xy-skel face"></i>
        </span>
        <span class="user-meta">
          <strong v-if="pending"><i class="xy-skel hold"></i></strong>
          <strong v-else>{{ nameText }}</strong>
          <em>{{ t('editProfile') }}</em>
        </span>
        <span class="chev" aria-hidden="true"></span>
      </button>
      <div class="head-acts">
        <button type="button" class="icon-btn" :aria-label="t('theme')" @click="toggle">
          <AppIcon :name="isDark ? 'sun' : 'moon'" :size="20" />
        </button>
        <button type="button" class="icon-btn" :aria-label="t('language')" @click="langRef?.open()">
          <AppIcon name="language" :size="20" />
        </button>
      </div>
    </header>
    <section class="asset">
      <button type="button" class="asset-cell" @click="$router.push('/wallet')">
        <span>{{ t('diamond') }}</span>
        <strong v-if="pending"><i class="xy-skel hold num"></i></strong>
        <strong v-else>{{ balanceText }}</strong>
      </button>
      <div class="asset-cell muted-cell">
        <span>{{ t('credit') }}</span>
        <strong v-if="pending"><i class="xy-skel hold num"></i></strong>
        <strong v-else>{{ creditText }}</strong>
      </div>
      <button v-if="canRecharge" type="button" class="asset-btn" @click="$router.push('/recharge')">{{ t('recharge') }}</button>
    </section>
    <button v-if="showVip" type="button" class="vip" @click="openVip">
      <div>
        <strong>{{ t('vip') }}</strong>
        <p v-if="vipHint">{{ vipHint }}</p>
        <p v-else>{{ t('vipLevel', { n: profile?.vip_level || 0 }) }}</p>
      </div>
      <span class="vip-go">{{ t('ok') }}</span>
    </button>
    <nav class="menu">
      <button v-for="item in menu" :key="item.key" type="button" class="row" @click="go(item)">
        <span class="row-ico"><AppIcon :name="item.icon" :size="20" /></span>
        <span class="lab">{{ item.label }}</span>
        <i class="chev"></i>
      </button>
    </nav>
    <LangSwitch ref="langRef" variant="hidden" persist />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { showConfirmDialog, showSuccessToast, showToast } from 'vant'
import { api, media } from '@/api'
import { useUserStore } from '@/stores/user'
import { useTheme } from '@/theme'
import AppIcon from '@/components/AppIcon.vue'
import LangSwitch from '@/components/LangSwitch.vue'

const { t } = useI18n()
const router = useRouter()
const user = useUserStore()
const { isDark, toggle } = useTheme()
const langRef = ref(null)
const profile = computed(() => user.profile)
const pending = computed(() => !!user.token && !profile.value)
const avatar = computed(() => media(profile.value?.avatar || (pending.value ? '' : user.config?.site_logo) || ''))
const letter = computed(() => {
  if (pending.value) return ''
  return (profile.value?.nickname || profile.value?.username || 'U').slice(0, 1)
})
const nameText = computed(() => {
  if (pending.value) return '…'
  return profile.value?.nickname || profile.value?.username || t('guestName')
})
const balanceText = computed(() => (pending.value ? '…' : (profile.value?.balance ?? 0)))
const creditText = computed(() => (pending.value ? '…' : (profile.value?.credit_score ?? 0)))
const canRecharge = computed(() => String(user.config.recharge_front_enabled ?? '1') !== '0')
const canService = computed(() => String(user.config.customer_service_enabled ?? '1') !== '0')
const configReady = computed(() => Object.keys(user.config || {}).length > 0)
const freeAll = computed(() => String(user.config?.video_free_all ?? '0') === '1')
const showVip = computed(() => configReady.value && !freeAll.value)
const vipHint = computed(() => {
  const price = Number(user.config.vip_price || 0)
  return price > 0 ? t('vipPriceHint', { n: price }) : ''
})
const menu = computed(() => {
  const items = [
    { key: 'orders', label: t('myOrders'), icon: 'orders', to: '/orders' },
    { key: 'wallet', label: t('wallet'), icon: 'wallet', to: '/wallet' },
    { key: 'notice', label: t('notice'), icon: 'notice', to: '/notices' },
    { key: 'settings', label: t('settings'), icon: 'settings', to: '/settings' },
    { key: 'security', label: t('accountSecurity'), icon: 'security', to: '/security' },
  ]
  if (canService.value) items.push({ key: 'service', label: t('service'), icon: 'service', to: '/service' })
  return items
})

function go(item) {
  if (item.to) router.push(item.to)
}

onMounted(async () => {
  if (!user.token) return router.replace('/login')
  await Promise.all([user.fetchProfile(), user.fetchConfig()])
})

async function openVip() {
  try {
    await showConfirmDialog({ title: t('vip'), message: vipHint.value || t('confirm') })
  } catch {
    return
  }
  try {
    await api.openVip()
    await user.fetchProfile()
    showSuccessToast(t('ok'))
  } catch (err) {
    if (err?.msg || err?.code) return
    showToast(err?.message || t('networkError'))
  }
}
</script>

<style scoped>
.mine { min-height: 100%; padding-bottom: 20px; background: var(--bg-soft); }
.head { display: flex; align-items: center; gap: 10px; padding: calc(14px + env(safe-area-inset-top, 0px)) 14px 14px; background: var(--bg-elevated); border-bottom: 1px solid var(--line); }
.user { flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; border: 0; background: transparent; color: inherit; text-align: left; cursor: pointer; padding: 0; }
.avatar { width: 54px; height: 54px; border-radius: 50%; overflow: hidden; background: var(--gold-soft); border: 1px solid var(--line); display: grid; place-items: center; flex: 0 0 auto; }
.face { width: 54px; height: 54px; border-radius: 50%; }
.hold { display: block; height: 16px; width: 108px; border-radius: 8px; }
.hold.num { height: 22px; width: 72px; }
.avatar img { width: 100%; height: 100%; object-fit: cover; }
.letter { font-size: 20px; font-weight: 700; color: var(--gold); }
.user-meta { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.user-meta strong { font-size: 17px; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--ink); }
.user-meta em { font-style: normal; font-size: 12px; color: var(--gold); }
.head-acts { display: flex; gap: 8px; flex: 0 0 auto; }
.icon-btn { width: 38px; height: 38px; border-radius: 50%; border: 1px solid var(--line-strong); background: var(--gold-soft); color: var(--gold); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; }
.icon-btn :deep(.app-icon) { color: var(--gold) !important; display: block; filter: drop-shadow(0 0 .5px currentColor); }
.chev { width: 8px; height: 8px; border-right: 1.5px solid var(--muted); border-bottom: 1.5px solid var(--muted); transform: rotate(-45deg); opacity: .55; flex: 0 0 auto; }
.asset { margin: 12px 12px 0; padding: 16px 14px; border-radius: 10px; background: var(--bg-elevated); box-shadow: 0 1px 4px #0000000f; display: flex; align-items: center; gap: 8px; }
.asset-cell { flex: 1; border: 0; background: transparent; color: inherit; text-align: left; padding: 0 4px; cursor: pointer; display: flex; flex-direction: column; gap: 4px; }
.muted-cell { cursor: default; }
.asset-cell span { font-size: 12px; color: var(--muted); }
.asset-cell strong { font-size: 22px; font-weight: 700; color: var(--ink); font-variant-numeric: tabular-nums; }
.asset-btn { flex: 0 0 auto; border: 0; background: linear-gradient(135deg, var(--gold-deep), var(--gold)); color: #fff; border-radius: 8px; padding: 10px 16px; font-size: 13px; font-weight: 650; cursor: pointer; }
.vip { margin: 10px 12px 0; width: calc(100% - 24px); display: flex; align-items: center; justify-content: space-between; gap: 12px; border: 0; border-radius: 10px; padding: 14px 16px; background: linear-gradient(100deg, #a8874a, #c9a86a 55%, #d4b87a); color: #fff; text-align: left; cursor: pointer; }
.vip strong { font-size: 15px; display: block; }
.vip p { margin: 4px 0 0; font-size: 11px; opacity: .9; }
.vip-go { flex: 0 0 auto; background: #fffffff2; color: var(--gold); border-radius: 6px; padding: 7px 14px; font-size: 12px; font-weight: 700; }
.menu { margin: 12px 12px 0; border-radius: 10px; overflow: hidden; background: var(--bg-elevated); box-shadow: 0 1px 4px #0000000f; }
.row { width: 100%; display: flex; align-items: center; gap: 12px; padding: 15px 14px; border: 0; border-bottom: 1px solid var(--line); background: transparent; color: var(--ink); font-size: 14px; text-align: left; cursor: pointer; }
.row:last-child { border-bottom: 0; }
.row:active { background: var(--gold-soft); }
.row-ico { width: 36px; height: 36px; border-radius: 10px; display: grid; place-items: center; background: var(--gold-soft); color: var(--gold); flex: 0 0 auto; }
.row-ico :deep(.app-icon) { color: var(--gold) !important; }
.lab { flex: 1; font-weight: 500; }
.row .chev { margin-left: auto; }
</style>
