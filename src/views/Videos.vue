<template>
  <div class="videos-page">
    <div class="tabs" role="tablist">
      <button type="button" class="tab" :class="{ on: categoryId === 0 }" @click="setCategory(0)">{{ t('all') }}</button>
      <button
        v-for="item in categories"
        :key="item.id"
        type="button"
        class="tab"
        :class="{ on: categoryId === item.id }"
        @click="setCategory(item.id)"
      >{{ pickField(locale, item, 'name') }}</button>
    </div>
    <div v-if="first && !rows.length" class="xy-skel-grid" aria-hidden="true">
      <i v-for="n in 6" :key="n" class="xy-skel thumb wide"></i>
    </div>
    <div v-else class="grid-2 list content-in">
      <button v-for="item in rows" :key="item.id" type="button" class="video-card" @click="$router.push(`/video/${item.id}`)">
        <div class="thumb">
          <SoftImg v-if="item.cover" fill :src="media(item.cover)" lazy img-class="thumb-img" />
          <span class="play" aria-hidden="true">▶</span>
          <span v-if="Number(item.duration) > 0" class="mark dur">{{ formatDuration(item.duration) }}</span>
          <span v-if="marksReady && !freeAll && Number(item.price) > 0" class="mark price">{{ t('currencySymbol') }}{{ Number(item.price).toFixed(0) }}</span>
          <span v-else-if="marksReady && freeAll" class="mark free">{{ t('free') }}</span>
        </div>
        <div class="meta">
          <strong>{{ pickField(locale, item, 'title') }}</strong>
          <p>
            <span>{{ t('views') }} {{ formatViews(item.views) }}</span>
            <span v-if="marksReady && !freeAll && Number(item.vip_level) > 0">VIP{{ item.vip_level }}</span>
          </p>
        </div>
      </button>
    </div>
    <div v-if="loading && rows.length" class="foot">{{ t('loading') }}</div>
    <div v-else-if="done && rows.length" class="foot">{{ t('noMore') }}</div>
    <div v-if="!first && !loading && done && !rows.length" class="empty-soft">{{ t('noVideos') }}</div>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { api, media } from '@/api'
import { pickField } from '@/i18n'
import { useUserStore } from '@/stores/user'
import SoftImg from '@/components/SoftImg.vue'

const LIMIT = 12
const { t, locale } = useI18n()
const user = useUserStore()
const marksReady = computed(() => Object.prototype.hasOwnProperty.call(user.config || {}, 'video_free_all'))
const freeAll = computed(() => String(user.config?.video_free_all ?? '0') === '1')
const categories = ref([])
const rows = ref([])
const categoryId = ref(0)
const loading = ref(false)
const done = ref(false)
const first = ref(true)
const page = ref(1)
const total = ref(0)
let seq = 0
let inflight = false

function formatDuration(value) {
  const seconds = Math.max(0, Math.floor(Number(value) || 0))
  if (!seconds) return ''
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const rest = seconds % 60
  if (hours > 0) return `${hours}:${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`
  return `${minutes}:${String(rest).padStart(2, '0')}`
}

function formatViews(value) {
  const count = Math.max(0, Math.floor(Number(value) || 0))
  if (count >= 1e4) return `${(count / 1e4).toFixed(1)}w`
  if (count >= 1e3) return `${(count / 1e3).toFixed(1)}k`
  return String(count)
}

function nearBottom() {
  const root = document.documentElement
  return window.innerHeight + window.scrollY >= root.scrollHeight - 160
}

async function load() {
  if (done.value || inflight) return
  inflight = true
  const token = ++seq
  loading.value = true
  try {
    const res = await api.videos({
      category_id: categoryId.value || undefined,
      page: page.value,
      limit: LIMIT,
    })
    if (token !== seq) return
    const list = res.data?.list || []
    total.value = Math.max(0, Number(res.data?.total || 0))
    rows.value = page.value === 1 ? list : rows.value.concat(list)
    page.value += 1
    if (!list.length || rows.value.length >= total.value || list.length < LIMIT) done.value = true
  } catch {
    if (token === seq) done.value = true
  } finally {
    if (token === seq) {
      loading.value = false
      first.value = false
    }
    inflight = false
  }
}

async function reset() {
  seq += 1
  inflight = false
  rows.value = []
  page.value = 1
  total.value = 0
  done.value = false
  loading.value = false
  first.value = true
  await nextTick()
  await load()
}

function onScroll() {
  if (done.value || inflight || first.value) return
  if (nearBottom()) load()
}

function setCategory(id) {
  if (categoryId.value === id) return
  categoryId.value = id
  reset()
}

onMounted(async () => {
  window.addEventListener('scroll', onScroll, { passive: true })
  try {
    await user.fetchConfig()
    const res = await api.videoCategories()
    categories.value = res.data || []
  } catch {
    /* keep empty categories */
  }
  await reset()
})

onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
})
</script>

<style scoped>
.videos-page {
  min-height:100%;
  padding-bottom:12px
}
.tabs {
  display:flex;
  gap:0;
  overflow-x:auto;
  background:var(--bg-elevated);
  border-bottom:1px solid var(--line);
  position:sticky;
  top:0;
  z-index:20;
  -webkit-overflow-scrolling:touch
}
.tab {
  flex:0 0 auto;
  position:relative;
  border:0;
  background:transparent;
  color:var(--muted);
  font-size:14px;
  padding:12px 14px;
  cursor:pointer;
  white-space:nowrap
}
.tab.on {
  color:var(--gold);
  font-weight:700
}
.tab.on:after {
  content:"";
  position:absolute;
  left:14px;
  right:14px;
  bottom:0;
  height:2px;
  border-radius:2px;
  background:var(--gold)
}
.xy-skel.thumb.wide {
  aspect-ratio:16 / 10
}
.list {
  padding:12px 14px 4px
}
.video-card {
  padding:0;
  border:0;
  cursor:pointer;
  width:100%;
  text-align:left;
  overflow:hidden;
  border-radius:var(--radius);
  background:var(--card-solid);
  border:1px solid var(--line);
  box-shadow:var(--shadow)
}
.thumb {
  position:relative;
  aspect-ratio:16 / 10;
  background:var(--cover-grad);
  overflow:hidden
}
.thumb-img {
  width:100%;
  height:100%;
  object-fit:cover;
  display:block
}
.play {
  position:absolute;
  left:50%;
  top:50%;
  width:40px;
  height:40px;
  margin:-20px 0 0 -20px;
  border-radius:50%;
  display:grid;
  place-items:center;
  font-size:13px;
  color:var(--gold);
  background:#0806088c;
  border:1px solid rgba(201,168,106,.45);
  padding-left:2px;
  z-index:1
}
.mark {
  position:absolute;
  bottom:6px;
  z-index:2;
  font-size:10px;
  padding:2px 6px;
  border-radius:3px;
  color:#fff;
  background:#0000008c
}
.mark.dur {
  left:6px
}
.mark.price,.mark.free {
  right:6px;
  background:var(--gold);
  color:var(--on-gold);
  font-weight:650
}
.mark.free {
  background:#5a9e6f;
  color:#fff
}
.meta {
  padding:10px 10px 12px
}
.meta strong {
  display:-webkit-box;
  -webkit-line-clamp:2;
  -webkit-box-orient:vertical;
  overflow:hidden;
  font-size:13px;
  font-weight:650;
  line-height:1.35;
  color:var(--ink);
  min-height:2.7em
}
.meta p {
  margin:6px 0 0;
  display:flex;
  justify-content:space-between;
  gap:8px;
  font-size:11px;
  color:var(--muted)
}
.foot {
  text-align:center;
  color:var(--muted);
  font-size:12px;
  padding:16px 12px
}

</style>
