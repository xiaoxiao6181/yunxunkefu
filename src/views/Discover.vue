<template>
  <div class="discover">
    <header class="head">
      <h1>{{ t('tipAuth') }}</h1>
    </header>
    <section class="block">
      <h2 class="sec-h">{{ t('featuredChannels') }}</h2>
      <div v-if="loading && !rows.length" class="list" aria-hidden="true">
        <div v-for="n in 3" :key="n" class="skel"></div>
      </div>
      <div v-else class="list">
        <button v-for="item in rows" :key="item.id" type="button" class="row" @click="$router.push(`/lottery/${item.id}`)">
          <div class="tempo">
            <strong>{{ minutes(item) }}</strong>
            <span>{{ t('minUnit') }}</span>
          </div>
          <div class="meta">
            <strong>{{ titleOf(item) }}</strong>
            <em>{{ t('suiteRhythm', { n: minutes(item) }) }}</em>
            <span class="live"><i></i>{{ t('tipProgress') }}</span>
          </div>
          <span class="go">{{ t('enterRoom') }}</span>
        </button>
      </div>
      <div v-if="ready && !rows.length" class="empty">{{ t('empty') }}</div>
    </section>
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
const ready = ref(false)

function minutes(item) {
  return Math.max(1, Math.round(Number(item?.interval_sec || 60) / 60))
}

function looksLikeLottery(name) {
  return /快三|彩票|くじ|サイコロ|lottery|k3|복권|xổ\s*số|หวย/i.test(name)
}

function titleOf(item) {
  const name = String(pickField(locale.value, item, 'name') || '').trim()
  return name && !looksLikeLottery(name) ? name : t('rhythmName', { n: minutes(item) })
}

onMounted(async () => {
  loading.value = true
  try {
    const data = (await api.lotteryList()).data || []
    rows.value = [...data].sort((a, b) => minutes(a) - minutes(b))
  } finally {
    loading.value = false
    ready.value = true
  }
})
</script>

<style scoped>
.discover { min-height: 100%; padding-bottom: 20px; background: var(--bg-soft); }
.head { padding: calc(14px + env(safe-area-inset-top, 0px)) 14px 12px; background: var(--bg-elevated); border-bottom: 1px solid var(--line); }
.head h1 { margin: 0; font-size: 18px; font-weight: 700; color: var(--ink); }
.head p { margin: 6px 0 0; font-size: 12px; line-height: 1.5; color: var(--muted); }
.block { padding: 10px 10px 0; }
.sec-h { margin: 0 2px 8px; font-size: 13px; font-weight: 650; color: var(--muted); }
.list { display: flex; flex-direction: column; gap: 8px; }
.skel { height: 76px; border-radius: 6px; background: var(--bg-elevated); box-shadow: 0 1px 3px #0000000f; }
.row { width: 100%; display: flex; align-items: center; gap: 12px; padding: 12px; border: 0; border-radius: 6px; background: var(--bg-elevated); box-shadow: 0 1px 3px #0000000f; color: inherit; text-align: left; cursor: pointer; }
.row:active { background: var(--gold-soft); }
.tempo { width: 48px; height: 48px; border-radius: 6px; background: var(--gold-soft); color: var(--gold); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; flex: 0 0 auto; }
.tempo strong { font-size: 18px; font-weight: 700; line-height: 1; }
.tempo span { font-size: 10px; opacity: .85; }
.meta { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.meta strong { font-size: 15px; font-weight: 650; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.meta em { font-style: normal; font-size: 12px; color: var(--muted); }
.live { display: inline-flex; align-items: center; gap: 5px; margin-top: 2px; font-size: 11px; color: var(--gold); }
.live i { width: 6px; height: 6px; border-radius: 50%; background: var(--gold); }
.go { flex: 0 0 auto; padding: 7px 10px; border-radius: 4px; font-size: 12px; font-weight: 650; color: #fff; background: var(--gold); }
.empty { padding: 36px 12px; text-align: center; color: var(--muted); font-size: 13px; }
</style>
