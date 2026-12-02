<template>
  <AuthScene :title="t('login')" :lead="t('loginLead')">
    <form class="panel" @submit.prevent="submit">
      <label class="field">
        <span>{{ t('username') }}</span>
        <input v-model="username" type="text" name="username" autocomplete="username" enterkeyhint="next" :placeholder="t('username')" />
      </label>
      <label class="field">
        <span>{{ t('password') }}</span>
        <input v-model="password" type="password" name="password" autocomplete="current-password" enterkeyhint="done" :placeholder="t('password')" />
      </label>
      <button class="login-btn" type="submit" :disabled="busy">{{ busy ? '…' : t('login') }}</button>
      <div class="links">
        <router-link v-if="canRegister" to="/register">{{ t('register') }}</router-link>
      </div>
      <button v-if="canGuest" type="button" class="guest-btn" :disabled="busy" @click="enterGuest">{{ t('guestEnter') }}</button>
    </form>
  </AuthScene>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { showFailToast, showSuccessToast } from 'vant'
import { api } from '@/api'
import { useUserStore } from '@/stores/user'
import AuthScene from '@/components/AuthScene.vue'

const { t, locale } = useI18n()
const route = useRoute()
const router = useRouter()
const user = useUserStore()
const username = ref('')
const password = ref('')
const busy = ref(false)
const configReady = computed(() => Object.keys(user.config || {}).length > 0)
const canGuest = computed(() => configReady.value && String(user.config.guest_enabled ?? '1') !== '0')
const canRegister = computed(() => String(user.config.register_enabled ?? '1') !== '0')

function nextPath() {
  const redirect = String(route.query.redirect || '').trim()
  return redirect.startsWith('/') && !redirect.startsWith('//') && !redirect.includes('://') ? redirect : '/home'
}

async function finish(token, profile, message) {
  user.setToken(token)
  user.profile = profile || null
  await router.replace(nextPath())
  showSuccessToast(t(message))
  api.updateProfile({ lang: locale.value }).catch(() => {})
}

async function submit() {
  if (busy.value) return
  const name = username.value.trim()
  const pass = password.value
  if (!name || !pass) {
    showFailToast(t('loginRequired'))
    return
  }
  busy.value = true
  try {
    const res = await api.login({ username: name, password: pass })
    const token = res?.data?.token
    if (!token) throw new Error('no token')
    await finish(token, res.data?.user, 'loginSuccess')
  } catch (err) {
    showFailToast(err?.msg || err?.message || t('networkError'))
  } finally {
    busy.value = false
  }
}

async function enterGuest() {
  if (busy.value) return
  busy.value = true
  try {
    const res = await api.guest()
    const token = res?.data?.token
    if (!token) throw new Error('no token')
    await finish(token, res.data?.user, 'loginSuccess')
  } catch (err) {
    showFailToast(err?.msg || err?.message || t('networkError'))
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.panel { width: 100%; display: grid; gap: 12px; }
.field { display: grid; gap: 6px; }
.field span { font-size: 12px; font-weight: 600; color: var(--muted); }
.field input { width: 100%; box-sizing: border-box; min-height: 46px; padding: 12px 14px; border-radius: 10px; border: 1px solid #eddde5; background: #faf6f8; color: #1c1714; font-size: 16px; line-height: 1.3; outline: none; -webkit-appearance: none; -moz-appearance: none; appearance: none; }
.field input:focus { border-color: var(--gold); background: #fff; }
html[data-theme=dark] .field input { background: var(--bg-soft); border-color: var(--line); color: var(--ink); }
.login-btn { width: 100%; margin-top: 4px; min-height: 46px; border: 0; border-radius: 10px; background: linear-gradient(135deg, #d4b87a, var(--gold)); color: #fff; font-size: 15px; font-weight: 700; cursor: pointer; box-shadow: 0 8px 18px #c9a86a47; }
.login-btn:disabled { opacity: .55; }
.links { display: flex; justify-content: flex-end; color: var(--gold); font-size: 13px; font-weight: 600; }
.links a { color: inherit; }
.guest-btn { width: 100%; min-height: 42px; border-radius: 10px; border: 1px solid rgba(201, 168, 106, .28); background: var(--gold-soft); color: var(--gold); font-size: 13px; font-weight: 650; cursor: pointer; }
.guest-btn:disabled { opacity: .55; }
</style>
