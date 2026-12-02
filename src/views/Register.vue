<template>
  <AuthScene :title="t('register')" :lead="t('registerLead')">
    <form class="panel" @submit.prevent="submit">
      <button class="back" type="button" @click="$router.back()">‹ {{ t('cancel') }}</button>
      <template v-if="open">
        <label class="field">
          <span>{{ t('username') }}</span>
          <input v-model="username" type="text" name="username" autocomplete="username" :placeholder="t('username')" />
        </label>
        <label class="field">
          <span>{{ t('password') }}</span>
          <input v-model="password" type="password" name="password" autocomplete="new-password" :placeholder="t('password')" />
        </label>
        <label class="field">
          <span>{{ t('invite') }}</span>
          <input v-model="invite" type="text" name="invite" autocomplete="off" :placeholder="inviteRequired ? t('invitePh') : t('invitePhOpt')" />
        </label>
        <button class="submit" type="submit" :disabled="busy">{{ busy ? '…' : t('register') }}</button>
        <router-link class="to-login" to="/login">{{ t('hasAccountLogin') }}</router-link>
      </template>
      <p v-else-if="configReady" class="muted">{{ t('registerClosed') }}</p>
    </form>
  </AuthScene>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { showFailToast, showSuccessToast, showToast } from 'vant'
import { api } from '@/api'
import { useUserStore } from '@/stores/user'
import AuthScene from '@/components/AuthScene.vue'

const { t, locale } = useI18n()
const route = useRoute()
const router = useRouter()
const user = useUserStore()
const username = ref('')
const password = ref('')
const invite = ref(String(route.query.code || route.query.invite || ''))
const busy = ref(false)
const configSettled = ref(false)
const configReady = computed(() => configSettled.value || Object.keys(user.config || {}).length > 0)
const open = computed(() => String(user.config.register_enabled ?? '1') !== '0')
const inviteRequired = computed(() => String(user.config.register_invite_required ?? '0') === '1')

onMounted(async () => {
  try {
    await user.fetchConfig(true)
  } finally {
    configSettled.value = true
  }
})

async function submit() {
  if (busy.value) return
  const code = invite.value.trim()
  if (inviteRequired.value && !code) {
    showToast(t('inviteNeed'))
    return
  }
  busy.value = true
  try {
    const res = await api.register({
      username: username.value,
      password: password.value,
      invite_code: code,
      lang: locale.value,
    })
    const token = res?.data?.token
    if (!token) throw new Error('no token')
    user.setToken(token)
    user.profile = res.data?.user || null
    await router.replace('/home')
    showSuccessToast(t('registerSuccess'))
  } catch (err) {
    showFailToast(err?.msg || err?.message || t('networkError'))
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.panel { width: 100%; display: grid; gap: 12px; }
.boot { display: grid; gap: 12px; }
.boot .line { height: 44px; border-radius: 6px; }
.boot .title { height: 46px; }
.back { justify-self: start; border: 0; background: transparent; color: var(--gold); font-size: 13px; font-weight: 600; padding: 0; cursor: pointer; }
.muted { color: var(--muted); text-align: center; margin: 8px 0; }
.field { display: grid; gap: 6px; }
.field span { font-size: 12px; font-weight: 600; color: var(--muted); }
.field input { width: 100%; box-sizing: border-box; min-height: 46px; padding: 12px 14px; border-radius: 10px; border: 1px solid #eddde5; background: #faf6f8; color: #1c1714; font-size: 16px; line-height: 1.3; outline: none; -webkit-appearance: none; -moz-appearance: none; appearance: none; }
.field input:focus { border-color: var(--gold); background: #fff; }
html[data-theme=dark] .field input { background: var(--bg-soft); border-color: var(--line); color: var(--ink); }
.submit { width: 100%; margin-top: 4px; min-height: 46px; border: 0; border-radius: 10px; background: linear-gradient(135deg, #d4b87a, var(--gold)); color: #fff; font-size: 15px; font-weight: 700; cursor: pointer; box-shadow: 0 8px 18px #c9a86a47; }
.submit:disabled { opacity: .55; }
.to-login { text-align: center; color: var(--gold); font-size: 13px; font-weight: 600; }
</style>
