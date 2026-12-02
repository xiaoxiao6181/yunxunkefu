<template>
  <div class="p acc-page">
    <van-nav-bar :title="t('recharge')" left-arrow @click-left="$router.back()" />
    <div v-if="!ready" class="boot" aria-busy="true">
      <i class="xy-skel line title"></i>
      <i class="xy-skel block"></i>
      <i class="xy-skel block short"></i>
    </div>
    <template v-else-if="enabled">
      <template v-if="accounts.length">
        <div class="tabs">
          <button
            v-for="item in visibleChannels"
            :key="item.code"
            type="button"
            :class="{ on: channel === item.code }"
            @click="pickChannel(item.code)"
          >{{ channelName(item.code) }}</button>
        </div>
        <div
          v-for="item in channelAccounts"
          :key="item.id"
          class="acc"
          :class="{ on: selected?.id === item.id }"
          @click="selected = item"
        >
          <div class="acc-top">
            <strong>{{ pickField(locale, item, 'name') || item.bank_name }}</strong>
            <em v-if="item.currency">{{ item.currency }}</em>
          </div>
          <p v-if="item.bank_name && item.channel === 'bank'">
            {{ item.bank_name }}
            <span v-if="item.extra">· {{ item.extra }}</span>
          </p>
          <div v-if="item.account_name && item.channel !== 'usdt'" class="copy-row">
            <span>{{ t('accountName') }} {{ item.account_name }}</span>
            <button type="button" class="copy-btn" @click.stop="copyText(item.account_name)">{{ t('copy') }}</button>
          </div>
          <div class="copy-row mono">
            <span>{{ item.account_no }}</span>
            <button type="button" class="copy-btn" @click.stop="copyText(item.account_no)">{{ t('copy') }}</button>
          </div>
          <p v-if="item.network" class="muted">{{ item.network }}</p>
          <p v-if="pickField(locale, item, 'instruction')" class="hint">{{ pickField(locale, item, 'instruction') }}</p>
          <p class="muted">{{ t('limit') }} {{ money(item.min_amount) }}{{ item.max_amount > 0 ? ' ~ ' + money(item.max_amount) : '+' }}</p>
          <img v-if="item.qr_image" :src="media(item.qr_image) || item.qr_image" class="qr" alt="" />
        </div>
        <van-field v-model="amount" type="number" :label="t('amount')" />
        <div class="quick">
          <button
            v-for="item in quickAmounts"
            :key="item"
            type="button"
            class="chip"
            :class="{ on: Number(amount) === item }"
            @click="amount = String(item)"
          >{{ item }}</button>
        </div>
        <van-field
          v-if="selected?.channel === 'bank'"
          v-model="payer"
          :label="t('payerName')"
          :placeholder="t('payerOptional')"
        />
        <van-button block round color="#C9A86A" :loading="submitting" @click="submit">{{ t('submitDeposit') }}</van-button>
        <p class="note">{{ t('depositHint') }}</p>
      </template>
      <div v-else class="closed card">{{ t('noDepositChannel') }}</div>
    </template>
    <div v-else class="closed card">
      <strong>{{ t('rechargeClosed') }}</strong>
      <p>{{ t('rechargeClosedHint') }}</p>
    </div>
    <div v-if="orders.length" class="orders">
      <h4>{{ t('recentDeposit') }}</h4>
      <div v-for="item in orders" :key="item.id" class="ord">
        <div>
          <strong>{{ money(item.amount) }}</strong>
          <span class="st" :class="'s' + item.status">{{ statusText(item.status) }}</span>
        </div>
        <p>{{ item.order_no }} · {{ item.created_at }}</p>
        <button v-if="item.status === 0" type="button" :disabled="cancelling" @click="cancelOrder(item)">{{ t('cancel') }}</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { showConfirmDialog, showFailToast, showSuccessToast } from 'vant'
import { api, media } from '@/api'
import { pickField } from '@/i18n'
import { useUserStore } from '@/stores/user'

const { t, locale } = useI18n()
const user = useUserStore()
const ready = ref(false)
const enabled = ref(1)
const accounts = ref([])
const channels = ref([])
const channel = ref('bank')
const selected = ref(null)
const amount = ref('100')
const payer = ref('')
const submitting = ref(false)
const cancelling = ref(false)
const orders = ref([])
const quickAmounts = computed(() => {
  const list = String(user.config?.recharge_quick_amounts || '100,300,500,1000,3000')
    .split(/[,，\s]+/)
    .map((item) => Number(item))
    .filter((item) => Number.isFinite(item) && item > 0)
    .slice(0, 10)
  return list.length ? list : [100, 300, 500, 1000, 3000]
})
const visibleChannels = computed(() => {
  const present = new Set(accounts.value.map((item) => item.channel))
  const source = channels.value.length
    ? channels.value
    : [
      { code: 'bank', name: t('chBank'), name_ja: t('chBank') },
      { code: 'usdt', name: t('chUsdt'), name_ja: t('chUsdt') },
      { code: 'other', name: t('chOther'), name_ja: t('chOther') },
    ]
  return source.filter((item) => present.has(item.code))
})
const channelAccounts = computed(() => accounts.value.filter((item) => item.channel === channel.value))

function money(value) {
  return Number(value || 0).toFixed(2)
}

function statusText(status) {
  return t(status === 1 ? 'depositPaid' : status === 2 ? 'cancelled' : 'depositPending')
}

function channelName(code) {
  const row = channels.value.find((item) => item.code === code)
  if (row) {
    const name = pickField(locale.value, row, 'name').trim()
    if (name) return name
  }
  return t(code === 'usdt' ? 'chUsdt' : code === 'other' ? 'chOther' : 'chBank')
}

function pickChannel(code) {
  channel.value = code
  selected.value = accounts.value.find((item) => item.channel === code) || null
}

function copyFallback(text) {
  const input = document.createElement('textarea')
  input.value = text
  input.setAttribute('readonly', '')
  input.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0'
  document.body.appendChild(input)
  input.focus()
  input.select()
  input.setSelectionRange(0, text.length)
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  document.body.removeChild(input)
  return ok
}

async function copyText(value) {
  const text = String(value ?? '').trim()
  if (!text) return showFailToast(t('empty'))
  try {
    if (navigator.clipboard?.writeText && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      showSuccessToast(t('copied'))
      return
    }
  } catch {
    /* fall through to execCommand */
  }
  if (copyFallback(text)) showSuccessToast(t('copied'))
  else showFailToast(t('copyFail'))
}

async function load() {
  try {
    await user.fetchConfig(true)
    const accountRes = await api.depositAccounts({ lang: locale.value })
    enabled.value = Number(accountRes.data?.enabled ?? 0)
    user.config.recharge_front_enabled = enabled.value ? '1' : '0'
    accounts.value = accountRes.data?.list || []
    channels.value = accountRes.data?.channels || []
    if (visibleChannels.value.length && !visibleChannels.value.some((item) => item.code === channel.value)) {
      channel.value = visibleChannels.value[0].code
    }
    if (!selected.value && channelAccounts.value.length) selected.value = channelAccounts.value[0]
    if (!amount.value || Number(amount.value) <= 0) amount.value = String(quickAmounts.value[0] || 100)
    const orderRes = await api.recharges()
    orders.value = orderRes.data?.list || []
  } finally {
    ready.value = true
  }
}

async function submit() {
  if (submitting.value || !selected.value) return
  submitting.value = true
  try {
    await api.recharge({
      amount: Number(amount.value),
      deposit_account_id: selected.value.id,
      payer_name: payer.value,
    })
    showSuccessToast(t('depositSubmitted'))
    await load()
  } finally {
    submitting.value = false
  }
}

async function cancelOrder(item) {
  if (cancelling.value) return
  await showConfirmDialog({
    title: t('cancel'),
    message: t('cancelDepositMsg'),
    confirmButtonText: t('confirm'),
    cancelButtonText: t('cancel'),
  })
  cancelling.value = true
  try {
    await api.rechargeCancel({ id: item.id })
    showSuccessToast(t('cancelled'))
    await load()
  } finally {
    cancelling.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.p.acc-page {
  padding:0 0 28px;
  display:flex;
  flex-direction:column;
  gap:10px
}
.p>.van-nav-bar {
  flex:0 0 auto
}
.boot { margin: 0 12px; display: grid; gap: 10px; }
.boot .block { height: 132px; border-radius: 6px; }
.boot .block.short { height: 88px; }
.closed {
  margin:0 12px;
  padding:24px 14px;
  text-align:center;
  border-radius:6px;
  background:var(--bg-elevated);
  box-shadow:0 1px 3px #0000000f
}
.closed strong {
  display:block;
  font-size:15px;
  font-weight:650;
  color:var(--ink)
}
.closed p {
  margin:8px 0 0;
  color:var(--muted);
  font-size:13px
}
.tabs {
  display:flex;
  gap:0;
  margin:0 12px;
  background:var(--bg-elevated);
  border-radius:6px;
  overflow:hidden;
  box-shadow:0 1px 3px #0000000f
}
.tabs button {
  flex:1;
  position:relative;
  height:40px;
  border:0;
  background:transparent;
  color:var(--muted);
  cursor:pointer;
  font-size:14px
}
.tabs button.on {
  color:var(--gold);
  font-weight:700
}
.tabs button.on:after {
  content:"";
  position:absolute;
  left:16px;
  right:16px;
  bottom:0;
  height:2px;
  border-radius:2px;
  background:var(--gold)
}
.acc {
  margin:0 12px;
  padding:12px 14px;
  cursor:pointer;
  border-radius:6px;
  background:var(--bg-elevated);
  box-shadow:0 1px 3px #0000000f;
  color:var(--ink);
  border:1px solid transparent
}
.acc.on {
  border-color:var(--gold)
}
.acc-top {
  display:flex;
  justify-content:space-between;
  align-items:center;
  gap:8px
}
.acc-top strong {
  font-weight:650
}
.acc-top em {
  color:var(--gold);
  font-style:normal;
  font-size:12px
}
.acc>p {
  margin:6px 0 0;
  font-size:13px;
  word-break:break-all
}
.copy-row {
  display:flex;
  align-items:flex-start;
  justify-content:space-between;
  gap:10px;
  margin-top:8px;
  font-size:13px;
  word-break:break-all;
  line-height:1.5
}
.copy-row span {
  flex:1;
  min-width:0
}
.copy-btn {
  flex:0 0 auto;
  border:1px solid var(--line);
  background:var(--gold-soft);
  color:var(--gold);
  font-size:12px;
  padding:4px 10px;
  border-radius:4px;
  cursor:pointer
}
.copy-btn:active {
  opacity:.85
}
.mono {
  font-family:ui-monospace,Consolas,monospace
}
.muted,.hint,.note {
  color:var(--muted);
  font-size:12px
}
.hint {
  margin-top:8px!important
}
.qr {
  width:120px;
  height:120px;
  object-fit:contain;
  margin-top:8px;
  border-radius:6px;
  background:#fff
}
.quick {
  display:grid;
  grid-template-columns:repeat(auto-fit,minmax(72px,1fr));
  gap:8px;
  margin:0 12px
}
.quick .chip {
  border:1px solid var(--line);
  background:var(--bg-elevated);
  color:var(--ink);
  border-radius:6px;
  min-height:40px;
  padding:8px 6px;
  font-size:14px;
  font-weight:600;
  cursor:pointer
}
.quick .chip.on {
  border-color:var(--gold);
  color:#fff;
  background:var(--gold)
}
.quick .chip:active {
  opacity:.9
}
.note {
  margin:0 12px;
  text-align:center
}
.orders {
  margin:4px 12px 0
}
.orders h4 {
  margin:8px 0 0;
  font-size:14px;
  font-weight:650;
  color:var(--ink)
}
.ord {
  padding:12px 14px;
  margin-top:8px;
  border-radius:6px;
  background:var(--bg-elevated);
  box-shadow:0 1px 3px #0000000f
}
.ord div {
  display:flex;
  justify-content:space-between;
  align-items:center
}
.ord p {
  margin:6px 0 0;
  color:var(--muted);
  font-size:12px
}
.ord button {
  margin-top:8px;
  border:0;
  background:transparent;
  color:var(--gold)
}
.st {
  font-size:12px
}
.s0 {
  color:var(--gold)
}
.s1 {
  color:#5a9e6f
}
.s2 {
  color:var(--muted)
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
