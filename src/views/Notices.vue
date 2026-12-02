<template>
  <div class="notices acc-page">
    <van-nav-bar :title="t('notice')" left-arrow @click-left="$router.back()" />
    <div v-if="loading" class="acc-list">
      <div v-for="n in 3" :key="n" class="skel"></div>
    </div>
    <div v-else-if="rows.length" class="acc-list">
      <article v-for="item in rows" :key="item.id" class="acc-item note">
        <div class="note-top">
          <span class="badge">{{ t('notice') }}</span>
          <time v-if="item.created_at">{{ item.created_at }}</time>
        </div>
        <h3>{{ pickField(locale, item, 'title') }}</h3>
        <p>{{ pickField(locale, item, 'content') }}</p>
      </article>
    </div>
    <div v-else class="empty-soft">{{ t('empty') }}</div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { api } from '@/api'
import { pickField } from '@/i18n'

const { t, locale } = useI18n()
const rows = ref([])
const loading = ref(true)

onMounted(async () => {
  try {
    const res = await api.notices()
    rows.value = res.data?.list || []
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.skel { height: 96px; border-radius: 6px; background: var(--bg-elevated); box-shadow: 0 1px 3px #0000000f; }
.empty-soft { padding: 48px 16px; text-align: center; color: var(--muted); font-size: 13px; }
.note-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; }
.badge { font-size: 11px; font-weight: 650; color: var(--gold); background: var(--gold-soft); border-radius: 3px; padding: 2px 6px; }
.note h3 { margin: 0; font-size: 15px; font-weight: 650; color: var(--ink); line-height: 1.4; }
.note p { margin: 8px 0 0; font-size: 13px; line-height: 1.7; color: var(--muted); white-space: pre-wrap; }
.note time { font-size: 11px; color: var(--muted); flex: 0 0 auto; }
</style>
