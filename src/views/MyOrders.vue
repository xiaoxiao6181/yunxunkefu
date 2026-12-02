<template>
  <div class="orders acc-page">
    <van-nav-bar :title="t('myOrders')" left-arrow @click-left="$router.back()" />
    <div v-if="loading" class="acc-list">
      <div v-for="n in 3" :key="n" class="skel"></div>
    </div>
    <div v-else-if="rows.length" class="acc-list">
      <div v-for="item in rows" :key="item.id" class="acc-item ord" @click="item.companion_id && $router.push(`/companion/${item.companion_id}`)">
        <div class="top">
          <div class="cover">
            <img v-if="item.avatar" :src="media(item.avatar)" alt="" />
            <span v-else class="ph">{{ (nameOf(item) || '?').slice(0, 1) }}</span>
          </div>
          <div class="meta">
            <strong>{{ nameOf(item) || '#' + item.companion_id }}</strong>
            <span>{{ item.order_no }}</span>
          </div>
          <em :class="'s' + item.status">{{ statusText(item.status) }}</em>
        </div>
        <div class="row"><span>{{ t('amount') }}</span><b>{{ moneyText(item, 'amount') || t('currencySymbol') + item.amount }}</b></div>
        <div v-if="item.appointment_at" class="row"><span>{{ t('appointmentAt') }}</span><b>{{ item.appointment_at }}</b></div>
        <div v-if="item.city" class="row"><span>{{ t('city') }}</span><b>{{ item.city }}</b></div>
        <div class="row"><span>{{ t('createdAt') }}</span><b>{{ item.created_at }}</b></div>
      </div>
    </div>
    <div v-else class="empty-soft">{{ t('noOrders') }}</div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { api, media } from '@/api'
import { moneyText, pickName } from '@/i18n'
import { useUserStore } from '@/stores/user'

const { t, locale } = useI18n()
const router = useRouter()
const user = useUserStore()
const rows = ref([])
const loading = ref(true)

function nameOf(item) {
  return pickName(locale.value, item.companion || { name: item.companion_name }, 'name') || item.companion_name || ''
}

function statusText(status) {
  return { 0: t('orderPending'), 1: t('orderConfirmed'), 2: t('orderDone'), 3: t('orderCancelled') }[status] || String(status)
}

onMounted(async () => {
  if (!user.token) return router.replace('/login')
  try {
    const res = await api.myOrders()
    rows.value = res.data?.list || []
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.skel { height: 120px; border-radius: 6px; background: linear-gradient(110deg, var(--skel-a) 22%, var(--skel-b) 38%, var(--skel-a) 52%); background-size: 200% 100%; animation: shimmer-b935f77f 1.1s linear infinite; }
.ord { cursor: pointer; }
.top { display: flex; gap: 10px; align-items: center; margin-bottom: 10px; }
.cover { position: relative; width: 52px; height: 66px; border-radius: 6px; overflow: hidden; flex: 0 0 auto; background: var(--img-ph); }
.cover img { width: 100%; height: 100%; object-fit: cover; object-position: center top; display: block; }
.cover .ph { display: grid; place-items: center; height: 100%; color: var(--gold); font-size: 18px; font-weight: 700; background: var(--gold-soft); }
.meta { flex: 1; min-width: 0; }
.meta strong { display: block; font-size: 15px; font-weight: 650; color: var(--ink); }
.meta span { display: block; color: var(--muted); font-size: 12px; margin-top: 4px; }
em { font-style: normal; font-size: 12px; color: var(--gold); flex: 0 0 auto; }
em.s2 { color: #5a9e6f; }
em.s3 { color: var(--muted); }
.row { display: flex; justify-content: space-between; gap: 12px; font-size: 13px; padding: 3px 0; color: var(--muted); }
.row b { color: var(--ink); font-weight: 600; }
@keyframes shimmer-b935f77f { to { background-position: -200% 0; } }
</style>
