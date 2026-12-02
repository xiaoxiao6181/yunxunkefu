<template>
  <div class="wallet acc-page">
    <van-nav-bar :title="t('wallet')" left-arrow @click-left="$router.back()" />
    <section class="bal-card">
      <span class="label">{{ t('diamond') }}</span>
      <strong v-if="balanceText === null"><i class="xy-skel hold"></i></strong>
      <strong v-else>{{ balanceText }}</strong>
    </section>
    <div class="quick">
      <button v-if="canRecharge" type="button" class="q" @click="$router.push('/recharge')">
        <span class="q-ico"><AppIcon name="recharge" :size="20" /></span>
        <span>{{ t('recharge') }}</span>
      </button>
      <button v-if="canWithdraw" type="button" class="q" @click="$router.push('/withdraw')">
        <span class="q-ico"><AppIcon name="withdraw" :size="20" /></span>
        <span>{{ t('withdraw') }}</span>
      </button>
      <button type="button" class="q" @click="$router.push('/banks')">
        <span class="q-ico"><AppIcon name="banks" :size="20" /></span>
        <span>{{ t('banks') }}</span>
      </button>
    </div>
    <nav class="acc-menu">
      <button type="button" @click="$router.push('/ledgers')">
        <span class="ico"><AppIcon name="ledgers" :size="18" /></span>
        <span class="lab">{{ t('ledgers') }}</span>
        <span class="chev"></span>
      </button>
      <button v-if="canWithdraw" type="button" @click="$router.push('/withdraw')">
        <span class="ico"><AppIcon name="records" :size="18" /></span>
        <span class="lab">{{ t('withdrawHistory') }}</span>
        <span class="chev"></span>
      </button>
    </nav>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { api } from '@/api'
import { useUserStore } from '@/stores/user'
import AppIcon from '@/components/AppIcon.vue'

const { t } = useI18n()
const user = useUserStore()
const overview = ref(null)
const ready = ref(false)
const balanceText = computed(() => {
  const walletBalance = overview.value?.balance
  if (walletBalance != null && walletBalance !== '') return walletBalance
  const profileBalance = user.profile?.balance
  if (profileBalance != null && profileBalance !== '') return profileBalance
  return ready.value ? 0 : null
})
const canRecharge = computed(() => String(user.config.recharge_front_enabled ?? '1') !== '0')
const canWithdraw = computed(() => String(user.config.withdraw_enabled ?? '1') !== '0')

onMounted(async () => {
  try {
    await user.fetchConfig()
    const res = await api.wallet()
    overview.value = res.data || {}
  } finally {
    ready.value = true
  }
})
</script>

<style scoped>
.bal-card { margin: 10px 12px 0; padding: 20px 16px; border-radius: var(--radius-sm); text-align: center; background: linear-gradient(135deg, var(--gold-deep), var(--gold)); box-shadow: var(--glow-gold); color: var(--on-gold); }
.label { display: block; font-size: 12px; opacity: .88; }
.bal-card strong { display: block; margin-top: 6px; font-size: 36px; font-weight: 700; color: var(--on-gold); }
.hold { height: 36px; width: 128px; margin: 8px auto 0; border-radius: 8px; background: linear-gradient(110deg, #ffffff55 22%, #ffffff99 38%, #ffffff55 52%); background-size: 200% 100%; }
.quick { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; padding: 10px 12px 0; }
.q { border: 0; background: var(--bg-elevated); border-radius: 6px; padding: 14px 8px 12px; color: var(--ink); display: grid; gap: 8px; place-items: center; font-size: 12px; box-shadow: 0 1px 3px #0000000f; cursor: pointer; }
.q-ico { width: 36px; height: 36px; border-radius: 10px; display: grid; place-items: center; background: var(--gold-soft); color: var(--gold); }
.acc-menu { margin-top: 10px; }
.acc-menu .ico { width: 32px; height: 32px; border-radius: 8px; display: grid; place-items: center; background: var(--gold-soft); color: var(--gold); }
</style>
