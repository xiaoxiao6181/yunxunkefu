<template>
  <div class="p acc-page">
    <van-nav-bar :title="t('accountSecurity')" left-arrow @click-left="$router.back()" />
    <div v-if="!ready" class="acc-panel first boot" aria-busy="true">
      <i class="xy-skel line title"></i>
      <i class="xy-skel line"></i>
      <i class="xy-skel line"></i>
      <i class="xy-skel block"></i>
    </div>
    <template v-else>
    <div class="acc-panel first">
      <h3>{{ t('loginPassword') }}</h3>
      <p class="hint">{{ t('loginPasswordHint') }}</p>
      <van-field v-model="oldPassword" type="password" :label="t('currentPassword')" />
      <van-field v-model="newPassword" type="password" :label="t('newPassword')" :placeholder="t('min6')" />
      <van-button block round color="#C9A86A" class="btn" @click="changeLogin">{{ t('changeLoginPassword') }}</van-button>
    </div>
    <div class="acc-panel">
      <h3>{{ t('payPassword') }}</h3>
      <p class="hint">{{ hasPay ? t('payPasswordHint') : t('payPasswordUnset') }}</p>
      <van-field v-if="hasPay" v-model="oldPay" type="password" :label="t('currentPassword')" />
      <van-field v-model="pay" type="password" :label="t('newPassword')" :placeholder="t('min6')" />
      <van-field v-model="pay2" type="password" :label="t('confirmPassword')" />
      <van-button block round color="#C9A86A" class="btn" @click="changePay">{{ hasPay ? t('changePayPassword') : t('setPayPassword') }}</van-button>
    </div>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { showSuccessToast, showToast } from 'vant'
import { api } from '@/api'
import { useUserStore } from '@/stores/user'

const { t } = useI18n()
const user = useUserStore()
const oldPassword = ref('')
const newPassword = ref('')
const oldPay = ref('')
const pay = ref('')
const pay2 = ref('')
const hasPay = computed(() => Number(user.profile?.has_pay_password) === 1)
const ready = ref(!!user.profile)

onMounted(async () => {
  try {
    await user.fetchProfile()
  } finally {
    ready.value = true
  }
})

async function changeLogin() {
  if (newPassword.value.length < 6) return showToast(t('min6'))
  await api.changePassword({ old_password: oldPassword.value, new_password: newPassword.value })
  oldPassword.value = ''
  newPassword.value = ''
  showSuccessToast(t('changed'))
}

async function changePay() {
  if (pay.value.length < 6) return showToast(t('min6'))
  if (pay.value !== pay2.value) return showToast(t('passwordMismatch'))
  await api.setPayPassword({ pay_password: pay.value, old_pay_password: oldPay.value })
  oldPay.value = ''
  pay.value = ''
  pay2.value = ''
  await user.fetchProfile()
  showSuccessToast(t('saved'))
}
</script>

<style scoped>
.first { margin-top: 10px; }
.boot { display: grid; gap: 10px; }
.boot .block { height: 108px; border-radius: 6px; }
.acc-panel h3 { margin: 0 0 6px; font-size: 15px; font-weight: 650; color: var(--ink); }
.hint { margin: 0 0 12px; color: var(--muted); font-size: 12px; line-height: 1.6; }
.btn { margin-top: 8px; }
:deep(.van-cell) { background: var(--bg-soft) !important; border-radius: 6px; margin-bottom: 8px; padding-left: 12px !important; padding-right: 12px !important; }
</style>
