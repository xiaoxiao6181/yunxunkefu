<template>
  <div class="page-comp">
    <div class="search-bar">
      <van-search
        v-model="keyword"
        :placeholder="t('search')"
        shape="round"
        background="transparent"
        show-action
        @search="reset"
        @clear="reset"
      >
        <template #action>
          <button type="button" class="search-go" @click="reset">{{ t('searchBtn') }}</button>
        </template>
      </van-search>
    </div>
    <div class="tabs" role="tablist">
      <button type="button" class="tab" :class="{ on: regionId === 0 }" @click="setRegion(0)">{{ t('all') }}</button>
      <button
        v-for="item in regions"
        :key="item.id"
        type="button"
        class="tab"
        :class="{ on: regionId === item.id }"
        @click="setRegion(item.id)"
      >{{ pickField(locale, item, 'name') }}</button>
    </div>
    <div v-if="categories.length || tags.length" class="sub-filters">
      <div v-if="categories.length" class="row">
        <button type="button" class="pill" :class="{ on: !categoryId }" @click="setCategory(0)">{{ t('all') }}</button>
        <button
          v-for="item in categories"
          :key="item.id"
          type="button"
          class="pill"
          :class="{ on: categoryId === item.id }"
          @click="setCategory(item.id)"
        >{{ pickField(locale, item, 'name') }}</button>
      </div>
      <div v-if="tags.length" class="row">
        <button
          v-for="item in tags"
          :key="item.id"
          type="button"
          class="pill soft"
          :class="{ on: tagId === item.id }"
          @click="setTag(tagId === item.id ? 0 : item.id)"
        >{{ pickField(locale, item, 'name') }}</button>
      </div>
    </div>
    <div v-if="first && !rows.length" class="xy-skel-grid" aria-hidden="true">
      <i v-for="n in 6" :key="n" class="xy-skel thumb"></i>
    </div>
    <div v-else class="grid-2 list content-in">
      <button v-for="item in rows" :key="item.id" type="button" class="person-card" @click="$router.push(`/companion/${item.id}`)">
        <div class="cover">
          <SoftImg v-if="item.avatar" fill :src="media(item.avatar)" lazy img-class="cover-img" />
          <span v-if="item.is_certified" class="card-badge">{{ t('certified') }}</span>
          <span v-if="item.airborne" class="card-tag">{{ t('airborne') }}</span>
          <span class="cover-name">{{ pickName(locale, item, 'name', regionOf(item)) }}</span>
        </div>
        <div class="meta">
          <p>
            {{ bodyLine(item) || pickField(locale, regionOf(item) || {}, 'name') || '—' }}
            <template v-if="item.age"> · {{ item.age }}</template>
          </p>
          <em v-if="priceOn && moneyText(item)">{{ moneyText(item) }}</em>
        </div>
      </button>
    </div>
    <div v-if="loading && rows.length" class="foot">{{ t('loading') }}</div>
    <div v-else-if="done && rows.length" class="foot">{{ t('noMore') }}</div>
    <div v-if="!first && !loading && done && !rows.length" class="empty-soft">{{ t('noResult') }}</div>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { api, media } from '@/api'
import { bodyLine, moneyText, pickField, pickName } from '@/i18n'
import { useUserStore } from '@/stores/user'
import SoftImg from '@/components/SoftImg.vue'

const LIMIT = 12
const { t, locale } = useI18n()
const route = useRoute()
const user = useUserStore()
const regions = ref([])
const categories = ref([])
const tags = ref([])
const rows = ref([])
const regionId = ref(Number(route.query.region_id || 0))
const categoryId = ref(0)
const tagId = ref(0)
const keyword = ref('')
const loading = ref(false)
const done = ref(false)
const first = ref(true)
const page = ref(1)
const total = ref(0)
let seq = 0
let inflight = false
const priceOn = computed(() => {
  const flag = user.config?.companion_price_enabled
  if (!Object.keys(user.config || {}).length || flag == null || flag === '') return false
  const value = String(flag).toLowerCase()
  return value === '1' || value === 'true' || value === 'on'
})

function regionOf(item) {
  return regions.value.find((row) => row.id === item.region_id) || regions.value.find((row) => row.id === regionId.value)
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
    const res = await api.companions({
      region_id: regionId.value || undefined,
      category_id: categoryId.value || undefined,
      tag_id: tagId.value || undefined,
      keyword: keyword.value.trim() || undefined,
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

function setRegion(id) {
  regionId.value = id
  reset()
}

function setCategory(id) {
  categoryId.value = id
  reset()
}

function setTag(id) {
  tagId.value = id
  reset()
}

watch(() => route.query.region_id, (value) => {
  const next = Number(value || 0)
  if (next !== regionId.value) {
    regionId.value = next
    reset()
  }
})

onMounted(async () => {
  window.addEventListener('scroll', onScroll, { passive: true })
  await user.fetchConfig()
  const [regionRes, categoryRes, tagRes] = await Promise.all([
    api.regions(),
    api.companionCategories(),
    api.companionTags(),
  ])
  regions.value = regionRes.data || []
  categories.value = categoryRes.data || []
  tags.value = tagRes.data || []
  await reset()
})

onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
})
</script>

<style scoped>
.page-comp {
  min-height:100%;
  padding-bottom:12px
}
.search-bar {
  position:sticky;
  top:0;
  z-index:20;
  background:var(--bg-elevated);
  border-bottom:1px solid var(--line)
}
.search-bar .van-search {
  padding:8px 10px
}
.search-bar .van-search__content {
  background:var(--bg-soft)!important;
  border:1px solid var(--line);
  border-radius:8px!important
}
.search-go {
  border:0;
  background:transparent;
  color:var(--gold);
  font-size:14px;
  font-weight:600;
  padding:0 4px 0 8px;
  cursor:pointer
}
.tabs {
  display:flex;
  gap:0;
  overflow-x:auto;
  background:var(--bg-elevated);
  border-bottom:1px solid var(--line);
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
.sub-filters {
  padding:8px 10px 4px;
  background:var(--bg-elevated);
  border-bottom:1px solid var(--line)
}
.row {
  display:flex;
  gap:8px;
  overflow-x:auto;
  padding-bottom:8px;
  -webkit-overflow-scrolling:touch
}
.pill {
  flex:0 0 auto;
  border:1px solid var(--line);
  background:var(--bg-soft);
  color:var(--muted);
  border-radius:4px;
  padding:5px 10px;
  font-size:12px;
  cursor:pointer
}
.pill.on {
  border-color:var(--gold);
  color:var(--gold);
  background:var(--gold-soft)
}
.list {
  padding:12px 14px 4px
}
.person-card {
  padding:0;
  border:0;
  cursor:pointer;
  width:100%;
  text-align:left
}
.cover-img {
  width:100%;
  height:100%;
  object-fit:cover;
  object-position:center 18%
}
.card-badge {
  position:absolute;
  top:8px;
  left:8px;
  z-index:2;
  padding:3px 8px;
  border-radius:999px;
  background:#00000073;
  color:#fff;
  font-size:10px
}
.card-tag {
  position:absolute;
  top:8px;
  right:8px;
  z-index:2;
  padding:3px 8px;
  border-radius:999px;
  background:var(--gold);
  color:var(--on-gold);
  font-size:10px;
  font-weight:650
}
.foot {
  text-align:center;
  color:var(--muted);
  font-size:12px;
  padding:16px 12px
}

</style>
