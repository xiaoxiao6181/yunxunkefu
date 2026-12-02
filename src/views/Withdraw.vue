<template>
  <div class="p acc-page">
    <van-nav-bar :title="t('withdraw')" left-arrow @click-left="$router.back()" />
    <div v-if="booting" class="boot" aria-busy="true">
      <i class="xy-skel block"></i>
      <i class="xy-skel line title"></i>
      <i class="xy-skel line"></i>
      <i class="xy-skel line"></i>
    </div>
    <template v-else>
    <div class="bal">
      <span>{{ t('diamond') }}</span>
      <strong>{{ balance }}</strong>
      <em>{{ t('walletLead') }}</em>
    </div>
    <van-field v-model="amount" type="number" :label="t('amount')" :placeholder="t('withdrawAmount')" />
    <van-field :model-value="bankLabel" is-link readonly :label="t('banks')" :placeholder="t('pickAccount')" @click="openSheet" />
    <van-field v-model="payPassword" type="password" :label="t('payPassword')" :placeholder="t('payPassword')" />
    <p v-if="feeText" class="fee">{{ feeText }}</p>
    <p class="tip">{{ hint }}</p>
    <van-button block round color="#C9A86A" :loading="submitting" @click="submit">{{ t('withdraw') }}</van-button>
    <div class="hist">
      <h3>{{ t('withdrawHistory') }}</h3>
      <van-empty v-if="!rows.length" :description="t('empty')" />
      <div v-for="row in rows" :key="row.id" class="hist-row card">
        <div>
          <b>-{{ row.amount }}</b>
          <span>{{ row.created_at }}</span>
        </div>
        <em>{{ statusText(row.status) }}</em>
      </div>
    </div>
    <van-action-sheet v-model:show="sheet" :actions="actions" @select="pickBank" />
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { showConfirmDialog, showSuccessToast, showToast } from 'vant'
import { api } from '@/api'
import { useUserStore } from '@/stores/user'

const { t } = useI18n()
const router = useRouter()
const user = useUserStore()
const amount = ref('')
const bankId = ref(0)
const bankLabel = ref('')
const payPassword = ref('')
const sheet = ref(false)
const submitting = ref(false)
const actions = ref([])
const rows = ref([])
const booting = ref(true)
const balance = computed(() => user.profile?.balance ?? 0)
const config = computed(() => user.config || {})
const feeText = computed(() => {
  const value = Number(amount.value)
  if (!value || value <= 0) return ''
  const rate = Number(config.value.withdraw_fee_rate ?? 0.02)
  const min = Number(config.value.withdraw_fee_min ?? 0)
  const max = Number(config.value.withdraw_fee_max ?? 0)
  let fee = Math.round(value * rate * 100) / 100
  if (min > 0) fee = Math.max(fee, min)
  if (max > 0) fee = Math.min(fee, max)
  const real = Math.round((value - fee) * 100) / 100
  return t('withdrawFeeEst', { fee, real })
})
const hint = computed(() => {
  const cfg = config.value
  const parts = [t('withdrawHint')]
  const min = Number(cfg.withdraw_min ?? 100)
  const max = Number(cfg.withdraw_max ?? 0)
  const multiple = Number(cfg.withdraw_multiple ?? 0)
  const start = String(cfg.withdraw_hour_start || '00:00')
  const end = String(cfg.withdraw_hour_end || '00:00')
  parts.push(t('minBetHint', { n: min }))
  if (max > 0) parts.push(t('withdrawMaxHint', { n: max }))
  if (multiple > 0) parts.push(t('withdrawMulHint', { n: multiple }))
  if (start !== end) parts.push(t('withdrawTimeHint', { s: start, e: end }))
  return parts.join(' · ')
})

function statusText(status) {
  const value = Number(status)
  return t(value === 1 ? 'approved' : value === 2 ? 'rejected' : 'pending')
}

async function loadHistory() {
  try {
    const res = await api.withdraws({ page: 1, page_size: 20 })
    rows.value = res.data?.list || res.data || []
  } catch {
    rows.value = []
  }
}

onMounted(async () => {
  try {
  await Promise.all([user.fetchProfile(), user.fetchConfig(), loadHistory()])
  if (String(user.config.withdraw_enabled ?? '1') === '0') {
    showToast(t('withdrawClosed'))
    return router.replace('/mine')
  }
  if (Number(user.profile?.has_pay_password) !== 1) {
    try {
      await showConfirmDialog({
        title: t('needPayTitle'),
        message: t('needPayMsg'),
        confirmButtonText: t('goSet'),
        cancelButtonText: t('cancel'),
      })
    } catch {
      return
    }
    return router.replace('/security')
  }
  const banks = (await api.banks()).data || []
  if (!banks.length) {
    try {
      await showConfirmDialog({
        title: t('needBankTitle'),
        message: t('needBankMsg'),
        confirmButtonText: t('goBind'),
        cancelButtonText: t('cancel'),
      })
    } catch {
      return
    }
    return router.replace('/banks')
  }
  actions.value = banks.map((item) => ({
    name: item.label || `${item.bank_name} ${item.account_no}`,
    id: item.id,
  }))
  const current = banks.find((item) => Number(item.is_default) === 1) || banks[0]
  bankId.value = current.id
  bankLabel.value = current.label || `${current.bank_name} ${current.account_no}`
  } finally {
    booting.value = false
  }
})

function openSheet() {
  if (!actions.value.length) return router.push('/banks')
  sheet.value = true
}

function pickBank(action) {
  bankId.value = action.id
  bankLabel.value = action.name
  sheet.value = false
}

async function submit() {
  if (submitting.value || !bankId.value) return
  submitting.value = true
  try {
    await api.withdraw({
      amount: Number(amount.value),
      bank_id: bankId.value,
      pay_password: payPassword.value,
    })
    showSuccessToast(t('withdrawSubmitted'))
    payPassword.value = ''
    await Promise.all([user.fetchProfile(), loadHistory()])
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.p.acc-page {
  padding:0 0 28px;
  display:flex;
  flex-direction:column;
  gap:10px
}
.boot { margin: 10px 12px 0; display: grid; gap: 10px; }
.boot .block { height: 92px; border-radius: 6px; }
.bal {
  margin:10px 12px 0;
  padding:20px 16px;
  text-align:center;
  border-radius:6px;
  color:var(--ink);
  background:var(--bg-elevated);
  box-shadow:0 1px 3px #0000000f
}
.bal span {
  font-size:12px;
  color:var(--muted)
}
.bal strong {
  display:block;
  margin-top:6px;
  font-size:34px;
  font-weight:700;
  color:var(--gold)
}
.bal em {
  display:block;
  margin-top:8px;
  font-style:normal;
  font-size:12px;
  color:var(--muted)
}
.fee {
  margin:0 12px;
  text-align:center;
  font-size:13px;
  color:var(--gold)
}
.tip {
  margin:0 12px;
  color:var(--muted);
  font-size:12px;
  text-align:center;
  line-height:1.6
}
.hist {
  margin:4px 12px 0
}
.hist h3 {
  margin:0 0 8px;
  font-size:14px;
  font-weight:650;
  color:var(--ink)
}
.hist-row {
  display:flex;
  justify-content:space-between;
  align-items:center;
  padding:12px 14px;
  margin-bottom:8px;
  border-radius:6px;
  background:var(--bg-elevated);
  box-shadow:0 1px 3px #0000000f
}
.hist-row b {
  color:var(--ink)
}
.hist-row span {
  display:block;
  margin-top:4px;
  font-size:11px;
  color:var(--muted)
}
.hist-row em {
  font-style:normal;
  font-size:12px;
  color:var(--gold)
}
.van-cell {
  margin:0 12px;
  background:var(--bg-elevated)!important;
  border-radius:6px;
  box-shadow:0 1px 3px #0000000f
}
.van-button {
  margin:0 12px;
  width:calc(100% - 24px);
  color:#fff!important
}

</style>
