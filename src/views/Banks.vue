<template>
  <div class="p acc-page">
    <van-nav-bar :title="t('banks')" left-arrow @click-left="$router.back()" />
    <div v-if="!ready" class="boot" aria-busy="true">
      <i v-for="n in 2" :key="n" class="xy-skel block"></i>
    </div>
    <div v-else-if="!rows.length" class="empty">{{ t('noBanks') }}</div>
    <div v-for="item in rows" :key="item.id" class="item">
      <div class="row">
        <strong>{{ channelText(item.channel) }}{{ item.bank_name ? ' · ' + item.bank_name : '' }}</strong>
        <em v-if="item.is_default == 1">{{ t('default') }}</em>
      </div>
      <p v-if="item.country || item.currency">{{ [countryText(item.country), item.currency].filter(Boolean).join(' · ') }}</p>
      <p>{{ item.account_name }}</p>
      <p class="mono">{{ item.account_no }}</p>
      <p v-if="item.network" class="muted">{{ item.network }}</p>
      <p v-if="item.channel === 'bank' && item.bank_code" class="muted">{{ t('swiftLabel') }} {{ item.bank_code }}</p>
      <p v-if="item.extra" class="muted">{{ item.extra }}</p>
      <div class="ops">
        <button v-if="item.is_default != 1" type="button" @click="setDefault(item)">{{ t('setDefault') }}</button>
        <button type="button" class="danger" @click="remove(item)">{{ t('delete') }}</button>
      </div>
    </div>
    <van-button v-if="ready" block round color="#C9A86A" @click="openAdd">{{ t('addBank') }}</van-button>
    <van-action-sheet v-model:show="channelOpen" :actions="channelActions" :cancel-text="t('cancel')" @select="pickChannel" />
    <van-popup v-model:show="formOpen" position="bottom" round :style="{ padding: '16px 14px 24px', maxHeight: '88%' }">
      <div class="sheet-title">{{ channelTitle }}</div>
      <van-field v-if="form.channel === 'bank'" :model-value="countryLabel" readonly :label="t('bankCountry')" />
      <p v-if="form.channel === 'bank' && countryHint" class="hint">{{ countryHint }}</p>
      <van-field v-if="form.channel === 'bank'" v-model="form.currency" :label="t('currency')" :readonly="currencyLocked" />
      <van-field
        v-if="form.channel === 'bank' && bankDict.length"
        v-model="form.bank_name"
        is-link
        readonly
        :label="t('bank')"
        :placeholder="t('pickBank')"
        @click="bankOpen = true"
      />
      <van-field
        v-else-if="form.channel === 'bank'"
        v-model="form.bank_name"
        :label="t('bank')"
        :placeholder="t('bankNamePh')"
      />
      <van-field
        v-if="form.channel === 'usdt'"
        v-model="form.network"
        is-link
        readonly
        :label="t('networkLabel')"
        :placeholder="t('networkPh')"
        @click="networkOpen = true"
      />
      <van-field
        v-if="form.channel === 'other'"
        v-model="form.bank_name"
        :label="t('walletType')"
        :placeholder="t('paypalPh')"
      />
      <van-field v-if="form.channel !== 'usdt'" v-model="form.account_name" :label="accountNameLabel" />
      <van-field v-model="form.account_no" :label="accountNoLabel" type="textarea" rows="2" autosize />
      <van-field
        v-if="form.channel === 'bank' && needSwift"
        v-model="form.bank_code"
        :label="t('swiftLabel')"
        :placeholder="swiftPlaceholder"
      />
      <van-field v-if="form.channel === 'bank' && extraLabel" v-model="form.extra" :label="extraLabel" />
      <van-field v-if="form.channel === 'other'" v-model="form.currency" :label="t('currency')" />
      <van-field
        v-if="hasPay"
        v-model="form.pay_password"
        type="password"
        :label="t('payPassword')"
        :placeholder="t('payPassword')"
      />
      <van-cell :title="t('setDefault')">
        <template #right-icon>
          <van-switch v-model="form.is_default" :active-value="1" :inactive-value="0" size="20px" />
        </template>
      </van-cell>
      <van-button block round color="#C9A86A" :loading="saving" @click="save">{{ t('save') }}</van-button>
    </van-popup>
    <van-action-sheet v-model:show="bankOpen" :actions="bankActions" :cancel-text="t('cancel')" @select="pickBank" />
    <van-action-sheet v-model:show="networkOpen" :actions="networks" @select="pickNetwork" />
    <van-dialog
      v-model:show="payOpen"
      :title="t('payPassword')"
      show-cancel-button
      :confirm-button-text="t('confirm')"
      :cancel-button-text="t('cancel')"
      :before-close="onBeforeClose"
    >
      <van-field v-model="payInput" type="password" :placeholder="t('payPassword')" />
    </van-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { showConfirmDialog, showFailToast, showSuccessToast } from 'vant'
import { api } from '@/api'
import { pickField, preferText } from '@/i18n'
import { useUserStore } from '@/stores/user'

const { t, locale } = useI18n()
const router = useRouter()
const user = useUserStore()
const rows = ref([])
const channelDict = ref([])
const countries = ref([])
const bankDict = ref([])
const defaultCountry = ref('JP')
const channelOpen = ref(false)
const formOpen = ref(false)
const bankOpen = ref(false)
const networkOpen = ref(false)
const payOpen = ref(false)
const payInput = ref('')
const saving = ref(false)
let resolvePay = null
let rejectPay = null
const form = reactive({
  channel: 'bank',
  country: 'JP',
  currency: 'JPY',
  bank_name: '',
  bank_code: '',
  network: '',
  account_name: '',
  account_no: '',
  extra: '',
  is_default: 1,
  pay_password: '',
})
const hasPay = computed(() => Number(user.profile?.has_pay_password) === 1)
const countryMeta = computed(() => countries.value.find((item) => item.code === form.country) || null)
const channelTitle = computed(() => (form.channel === 'usdt' ? t('chUsdt') : form.channel === 'other' ? t('chOther') : t('chBank')))
const countryLabel = computed(() => {
  if (!countryMeta.value) return ''
  return (pickField(locale.value, countryMeta.value, 'name') || preferText(locale.value, countryMeta.value.name, countryMeta.value.name_ja)) + ' · ' + countryMeta.value.currency
})
const countryHint = computed(() => {
  if (!countryMeta.value) return ''
  return pickField(locale.value, {
    hint: countryMeta.value.hint_zh,
    hint_zh: countryMeta.value.hint_zh,
    hint_ja: countryMeta.value.hint_ja,
    hint_tw: countryMeta.value.hint_tw,
    hint_ko: countryMeta.value.hint_ko,
    hint_en: countryMeta.value.hint_en,
    hint_vi: countryMeta.value.hint_vi,
    hint_th: countryMeta.value.hint_th,
  }, 'hint') || preferText(locale.value, countryMeta.value.hint_zh, countryMeta.value.hint_ja)
})
const accountNameLabel = computed(() => t('accountName'))
const accountNoLabel = computed(() => {
  if (form.channel === 'usdt') return t('address')
  if (form.channel === 'bank') {
    const meta = countryMeta.value
    const label = pickField(locale.value, {
      no: meta?.no_zh,
      no_zh: meta?.no_zh,
      no_ja: meta?.no_ja,
      no_tw: meta?.no_tw,
      no_ko: meta?.no_ko,
      no_en: meta?.no_en,
      no_vi: meta?.no_vi,
      no_th: meta?.no_th,
    }, 'no') || preferText(locale.value, meta?.no_zh, meta?.no_ja)
    if (label) return label
  }
  return t('accountNo')
})
const extraLabel = computed(() => {
  const meta = countryMeta.value
  return pickField(locale.value, {
    extra: meta?.extra_zh,
    extra_zh: meta?.extra_zh,
    extra_ja: meta?.extra_ja,
    extra_tw: meta?.extra_tw,
    extra_ko: meta?.extra_ko,
    extra_en: meta?.extra_en,
    extra_vi: meta?.extra_vi,
    extra_th: meta?.extra_th,
  }, 'extra') || preferText(locale.value, meta?.extra_zh, meta?.extra_ja) || ''
})
const needSwift = computed(() => form.channel === 'bank' && Number(countryMeta.value?.swift || 0) === 1)
const swiftPlaceholder = computed(() => (Number(countryMeta.value?.swift || 0) === 1 ? t('swiftRequired') : t('swiftOptional')))
const currencyLocked = computed(() => form.channel === 'bank' && !!countryMeta.value?.currency)
const channelActions = computed(() => channelDict.value.map((item) => ({
  name: item.code === 'usdt' ? t('chUsdt') : item.code === 'other' ? t('chOther') : t('chBank'),
  code: item.code,
})))
const bankActions = computed(() => bankDict.value.map((item) => ({
  name: pickField(locale.value, item, 'name') || item.name,
  code: item.code,
})))
const networks = [{ name: 'TRC20' }, { name: 'ERC20' }, { name: 'BEP20' }]

function channelText(code) {
  return t(code === 'usdt' ? 'chUsdt' : code === 'other' ? 'chOther' : 'chBank')
}

function countryText(code) {
  const meta = countries.value.find((item) => item.code === code)
  return meta ? pickField(locale.value, meta, 'name') || preferText(locale.value, meta.name, meta.name_ja) : code || ''
}

const ready = ref(false)

async function load() {
  try {
  const [bankRes, dictRes] = await Promise.all([
    api.banks(),
    api.bankDict(),
    user.fetchProfile(),
  ])
  rows.value = bankRes.data || []
  const data = dictRes.data || {}
  channelDict.value = data.channels || [
    { code: 'bank', name: t('chBank'), name_ja: t('chBank') },
    { code: 'usdt', name: t('chUsdt'), name_ja: t('chUsdt') },
    { code: 'other', name: t('chOther'), name_ja: t('chOther') },
  ]
  bankDict.value = data.banks || []
  defaultCountry.value = data.country || 'JP'
  const meta = data.country_meta
  countries.value = data.countries?.length ? data.countries : meta ? [meta] : []
  if (form.channel === 'bank') {
    form.country = defaultCountry.value
    if (meta?.currency) form.currency = meta.currency
  }
  } finally {
    ready.value = true
  }
}

function openAdd() {
  if (Number(user.profile?.has_pay_password) !== 1) {
    askSetPay()
    return
  }
  channelOpen.value = true
}

async function askSetPay() {
  try {
    await showConfirmDialog({
      title: t('needPayTitle'),
      message: t('needPayBankMsg'),
      confirmButtonText: t('goSet'),
      cancelButtonText: t('cancel'),
    })
    await router.push('/security')
  } catch {
    /* stay on the page */
  }
}

function pickChannel(action) {
  const meta = countries.value.find((item) => item.code === defaultCountry.value)
  Object.assign(form, {
    channel: action.code,
    country: action.code === 'bank' ? defaultCountry.value : '',
    currency: action.code === 'usdt' ? 'USDT' : action.code === 'bank' ? (meta?.currency || 'JPY') : 'USD',
    bank_name: '',
    bank_code: '',
    network: action.code === 'usdt' ? 'TRC20' : '',
    account_name: '',
    account_no: '',
    extra: '',
    is_default: rows.value.length ? 0 : 1,
    pay_password: '',
  })
  if (action.code === 'bank' && Number(meta?.swift || 0) !== 1) form.bank_code = ''
  channelOpen.value = false
  formOpen.value = true
}

function pickBank(action) {
  form.bank_name = action.name
  bankOpen.value = false
}

function pickNetwork(action) {
  form.network = action.name
  form.bank_name = 'USDT-' + action.name
  networkOpen.value = false
}

async function save() {
  if (saving.value) return
  saving.value = true
  try {
    const payload = { ...form, is_default: form.is_default ? 1 : 0 }
    if (!needSwift.value) payload.bank_code = ''
    await api.bankSave(payload)
    showSuccessToast(t('saved'))
    formOpen.value = false
    await load()
  } finally {
    saving.value = false
  }
}

async function setDefault(item) {
  let password = ''
  if (hasPay.value) {
    try {
      password = await askPay()
    } catch {
      return
    }
  }
  await api.bankSave({
    id: item.id,
    channel: item.channel || 'bank',
    country: item.country || '',
    currency: item.currency || '',
    bank_name: item.bank_name,
    bank_code: item.bank_code,
    network: item.network,
    account_name: item.account_name,
    account_no: item.account_no,
    extra: item.extra || '',
    is_default: 1,
    pay_password: password,
  })
  await load()
}

function askPay() {
  payInput.value = ''
  payOpen.value = true
  return new Promise((resolve, reject) => {
    resolvePay = resolve
    rejectPay = reject
  })
}

function onBeforeClose(action) {
  if (action === 'confirm') {
    const value = payInput.value.trim()
    if (!value) {
      showFailToast(t('payPassword'))
      return false
    }
    resolvePay?.(value)
    resolvePay = null
    rejectPay = null
    return true
  }
  rejectPay?.()
  resolvePay = null
  rejectPay = null
  return true
}

async function remove(item) {
  await showConfirmDialog({
    title: t('deleteBankTitle'),
    message: t('deleteBankMsg'),
    confirmButtonText: t('confirm'),
    cancelButtonText: t('cancel'),
  })
  let password = ''
  if (hasPay.value) {
    try {
      password = await askPay()
    } catch {
      return
    }
  }
  await api.bankDelete({ id: item.id, pay_password: password })
  showSuccessToast(t('ok'))
  await load()
}

onMounted(async () => {
  await user.fetchProfile().catch(() => {})
  await load()
})

watch(locale, async () => {
  await load()
  if (form.channel === 'bank') {
    form.bank_name = ''
    form.country = defaultCountry.value
  }
})
</script>

<style scoped>
.p.acc-page {
  padding:0 0 24px;
  display:flex;
  flex-direction:column;
  gap:8px
}
.boot { margin: 8px 12px 0; display: grid; gap: 8px; }
.boot .block { height: 112px; border-radius: 6px; }
.empty {
  margin:8px 12px;
  padding:28px 14px;
  text-align:center;
  color:var(--muted);
  border-radius:6px;
  background:var(--bg-elevated);
  box-shadow:0 1px 3px #0000000f
}
.item {
  margin:0 12px;
  padding:12px 14px;
  border-radius:6px;
  background:var(--bg-elevated);
  box-shadow:0 1px 3px #0000000f
}
.row {
  display:flex;
  justify-content:space-between;
  align-items:center
}
.row strong {
  font-weight:650;
  color:var(--ink)
}
.row em {
  font-style:normal;
  font-size:11px;
  color:#fff;
  background:var(--gold);
  border-radius:4px;
  padding:2px 8px
}
p {
  margin:6px 0 0;
  color:var(--muted);
  font-size:13px
}
.mono {
  word-break:break-all;
  color:var(--text)
}
.muted {
  font-size:12px
}
.hint {
  margin:0 0 8px;
  font-size:12px;
  color:var(--muted);
  line-height:1.5
}
.ops {
  display:flex;
  gap:12px;
  margin-top:10px
}
.ops button {
  border:0;
  background:transparent;
  color:var(--gold);
  font-size:13px
}
.ops .danger {
  color:#c45c5c
}
.sheet-title {
  font-weight:650;
  margin-bottom:10px;
  color:var(--ink);
  font-size:15px
}
.van-button--block {
  margin:4px 12px 0;
  width:calc(100% - 24px);
  color:#fff!important
}
.van-cell {
  background:var(--bg-elevated)!important;
  border-radius:6px
}
.van-popup {
  background:var(--bg-elevated)!important;
  color:var(--ink)
}

</style>
