<template>
  <div class="ledgers acc-page">
    <van-nav-bar :title="t('ledgers')" left-arrow @click-left="$router.back()" />
    <div v-if="loading" class="acc-list">
      <div v-for="n in 5" :key="n" class="skel"></div>
    </div>
    <div v-else-if="rows.length" class="acc-list">
      <div v-for="item in rows" :key="item.id" class="acc-item row">
        <div>
          <strong>{{ label(item.type) }}</strong>
          <span>{{ item.remark || item.created_at }}</span>
        </div>
        <em :class="{ plus: Number(item.amount) > 0 }">{{ Number(item.amount) > 0 ? '+' : '' }}{{ item.amount }}</em>
      </div>
    </div>
    <div v-else class="empty-soft">{{ t('empty') }}</div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { api } from '@/api'

const { t } = useI18n()
const rows = ref([])
const loading = ref(true)
const names = {
  recharge: 'ledgerRecharge',
  gift: 'ledgerGift',
  withdraw: 'ledgerWithdraw',
  order: 'ledgerOrder',
  tip: 'ledgerTip',
  video: 'ledgerVideo',
  adjust: 'ledgerAdjust',
  lottery: 'ledgerLottery',
}

function label(type) {
  const key = names[String(type || '')]
  return key ? t(key) : String(type || '')
}

onMounted(async () => {
  try {
    const res = await api.ledgers()
    rows.value = res.data?.list || []
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.skel { height: 56px; border-radius: 6px; background: linear-gradient(110deg, var(--skel-a) 22%, var(--skel-b) 38%, var(--skel-a) 52%); background-size: 200% 100%; animation: shimmer-a0592eb9 1.1s linear infinite; }
.row { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
.row strong { display: block; font-weight: 600; color: var(--ink); font-size: 14px; }
.row span { display: block; margin-top: 4px; font-size: 11px; color: var(--muted); }
.row em { font-style: normal; font-size: 16px; font-weight: 700; color: var(--ink); font-variant-numeric: tabular-nums; }
.row em.plus { color: var(--gold); }
@keyframes shimmer-a0592eb9 { to { background-position: -200% 0; } }
</style>
