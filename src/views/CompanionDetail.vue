<template>
  <div class="detail page-sub">
    <van-nav-bar
      :title="loading ? '…' : pickName(locale, row, 'name', regionOf(row))"
      left-arrow
      fixed
      placeholder
      @click-left="$router.back()"
    />
    <template v-if="loading">
      <div class="hero solo" aria-hidden="true"><i class="xy-skel dark hero-fill"></i></div>
      <div class="info card" aria-hidden="true">
        <i class="xy-skel line title"></i>
        <i class="xy-skel line mid" style="margin-top:12px;"></i>
        <i class="xy-skel line lead"></i>
        <i class="xy-skel line" style="margin-top:16px;height:72px;border-radius:10px;"></i>
      </div>
    </template>
    <template v-else>
      <van-swipe
        v-if="photos.length"
        ref="swipeRef"
        class="hero-swipe content-in"
        :loop="false"
        :show-indicators="photos.length > 1"
        indicator-color="#C9A86A"
        @change="onSwipe"
      >
        <van-swipe-item v-for="(photo, index) in photos" :key="index">
          <div class="hero" :style="bgStyle(photo)"></div>
        </van-swipe-item>
      </van-swipe>
      <div v-else-if="row" class="hero solo content-in" :style="soloStyle">
        <span class="hero-name">{{ pickName(locale, row, 'name', regionOf(row)) }}</span>
      </div>
      <div v-if="photos.length > 1" ref="thumbsRef" class="thumbs content-in">
        <button
          v-for="(photo, index) in photos"
          :key="'t' + index"
          type="button"
          class="thumb"
          :class="{ on: index === slide }"
          @click="pickThumb(index)"
        >
          <img :src="media(photo)" alt="" />
        </button>
      </div>
      <div v-if="row" class="info card content-in">
        <div class="name-row">
          <h1>{{ pickName(locale, row, 'name', regionOf(row)) }}</h1>
          <div class="flags">
            <span v-if="row.is_certified" class="chip-soft">{{ t('certified') }}</span>
            <span v-if="row.airborne" class="chip-soft">{{ t('airborne') }}</span>
          </div>
        </div>
        <p v-if="row.views || row.likes" class="stats">{{ t('views') }} {{ row.views || 0 }} · {{ t('likes') }} {{ row.likes || 0 }}</p>
        <dl class="kv">
          <div v-if="row.height">
            <dt>{{ t('height') }}</dt>
            <dd>{{ row.height }}cm</dd>
          </div>
          <div v-if="row.age">
            <dt>{{ t('age') }}</dt>
            <dd>{{ t('ageYears', { n: row.age }) }}</dd>
          </div>
          <div v-if="measurements(row)">
            <dt>{{ t('measurements') }}</dt>
            <dd>{{ measurements(row) }}</dd>
          </div>
          <div v-if="row.bust">
            <dt>{{ t('bust') }}</dt>
            <dd>{{ row.bust }}</dd>
          </div>
          <div>
            <dt>{{ t('city') }}</dt>
            <dd>{{ row.service_city }}</dd>
          </div>
          <div v-if="priceOn && moneyText(row)">
            <dt>{{ t('price') }}</dt>
            <dd class="price">{{ moneyText(row) }}</dd>
          </div>
        </dl>
        <div v-if="row.tags?.length" class="chip-row">
          <span v-for="tag in row.tags" :key="tag.id" class="chip-soft">{{ pickField(locale, tag, 'name') }}</span>
        </div>
        <p class="intro">{{ pickField(locale, row, 'intro') }}</p>
      </div>
      <div v-if="row && (tipOn || bookOn)" class="actions app-fixed-bar content-in" :class="{ single: !(tipOn && bookOn) }">
        <button v-if="tipOn" class="btn-ghost" type="button" @click="tipOpen = true">{{ t('tip') }}</button>
        <button v-if="bookOn" class="btn-primary" type="button" @click="bookOpen = true">{{ t('book') }}</button>
      </div>
    </template>
    <van-popup v-model:show="bookOpen" position="bottom" round :style="{ padding: '18px 16px 24px' }">
      <h3 class="sheet-title">{{ t('book') }}</h3>
      <van-field v-model="bookForm.appointment_at" :label="t('appointmentAt')" :placeholder="t('appointmentAtPh')" />
      <van-field v-model="bookForm.city" :label="t('city')" :placeholder="row?.service_city || ''" />
      <van-field v-model="bookForm.remark" :label="t('remark')" type="textarea" rows="2" />
      <p v-if="priceOn && moneyText(row)" class="sheet-price">{{ t('price') }}: {{ moneyText(row) }}</p>
      <button class="btn-primary sheet-btn" type="button" :disabled="booking" @click="submitBook">{{ t('bookConfirm') }}</button>
    </van-popup>
    <van-popup v-model:show="tipOpen" position="bottom" round :style="{ padding: '18px 16px 24px' }">
      <h3 class="sheet-title">{{ t('tip') }}</h3>
      <van-field v-model="tipForm.amount" type="number" :label="t('tipAmount')" />
      <van-field v-model="tipForm.message" :label="t('tipMessage')" />
      <div class="chip-row tip-presets">
        <button v-for="preset in tipPresets" :key="preset" type="button" class="chip" @click="tipForm.amount = String(preset)">{{ preset }}</button>
      </div>
      <button class="btn-primary sheet-btn" type="button" :disabled="tipping" @click="submitTip">{{ t('confirm') }}</button>
    </van-popup>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { showSuccessToast, showToast } from 'vant'
import { api, media } from '@/api'
import { measurements, moneyText, pickField, pickName } from '@/i18n'
import { useUserStore } from '@/stores/user'

const { t, locale } = useI18n()
const route = useRoute()
const router = useRouter()
const user = useUserStore()
const row = ref(null)
const regions = ref([])
const loading = ref(true)
const slide = ref(0)
const swipeRef = ref()
const thumbsRef = ref()
const bookOpen = ref(false)
const tipOpen = ref(false)
const booking = ref(false)
const tipping = ref(false)
const tipPresets = [10, 50, 100, 300]
const bookForm = reactive({ appointment_at: '', city: '', remark: '' })
const tipForm = reactive({ amount: '50', message: '' })

function flag(key, fallback = true) {
  const value = user.config?.[key]
  if (value == null || value === '') return fallback
  const text = String(value).toLowerCase()
  return text === '1' || text === 'true' || text === 'on'
}

const tipOn = computed(() => flag('companion_tip_enabled', true))
const bookOn = computed(() => flag('companion_book_enabled', true))
const priceOn = computed(() => flag('companion_price_enabled', true))

function stripUrl(value) {
  return String(value || '').replace(/^https?:\/\/[^/]+/i, '').split('?')[0]
}

const photos = computed(() => {
  const item = row.value
  if (!item) return []
  let images = item.images
  if (typeof images === 'string' && images.trim()) {
    try {
      images = JSON.parse(images)
    } catch {
      images = []
    }
  }
  const list = Array.isArray(images) ? images : []
  const urls = []
  const seen = new Set()
  for (const source of [item.cover, item.avatar, ...list]) {
    if (!source || typeof source !== 'string') continue
    const url = media(source) || source
    const key = stripUrl(url)
    if (!key || seen.has(key)) continue
    seen.add(key)
    urls.push(url)
  }
  return urls
})
const soloStyle = computed(() => bgStyle(photos.value[0] || row.value?.avatar || row.value?.cover))

function bgStyle(value) {
  const url = media(value)
  if (!url) return {}
  return {
    backgroundImage: `linear-gradient(180deg,transparent 42%,var(--overlay)),url("${url.replace(/"/g, '%22')}")`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  }
}

watch(photos, async () => {
  slide.value = 0
  await nextTick()
  swipeRef.value?.swipeTo(0, { immediate: true })
})

function onSwipe(index) {
  slide.value = index
  scrollThumb(index)
}

function pickThumb(index) {
  if (index === slide.value) return
  slide.value = index
  swipeRef.value?.swipeTo(index)
  scrollThumb(index)
}

function scrollThumb(index) {
  const root = thumbsRef.value
  if (!root) return
  const child = root.children[index]
  child?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
}

function regionOf(item) {
  return (item && regions.value.find((region) => Number(region.id) === Number(item.region_id))) || null
}

let loadSeq = 0
async function loadDetail(id) {
  const seq = ++loadSeq
  loading.value = true
  row.value = null
  slide.value = 0
  bookOpen.value = false
  tipOpen.value = false
  bookForm.appointment_at = ''
  bookForm.remark = ''
  bookForm.city = ''
  tipForm.message = ''
  tipForm.amount = '50'
  try {
    await user.fetchConfig(true)
    const [detailRes, regionRes] = await Promise.all([
      api.companionDetail(id),
      api.regions(),
    ])
    if (seq !== loadSeq) return
    regions.value = regionRes?.data || []
    row.value = detailRes.data
    bookForm.city = String(detailRes.data?.service_city || '')
  } catch {
    if (seq === loadSeq) row.value = null
  } finally {
    if (seq === loadSeq) loading.value = false
  }
}

onMounted(() => {
  loadDetail(route.params.id)
})

watch(() => route.params.id, (id, prev) => {
  if (id && id !== prev) loadDetail(id)
})

function needLogin() {
  if (user.token) return false
  router.push('/login')
  return true
}

async function submitBook() {
  if (needLogin() || !row.value || booking.value) return
  booking.value = true
  try {
    await api.book({
      companion_id: row.value.id,
      appointment_at: bookForm.appointment_at || undefined,
      city: bookForm.city || undefined,
      remark: bookForm.remark || undefined,
    })
    bookOpen.value = false
    showSuccessToast(t('ok'))
  } catch (err) {
    if (err?.msg || err?.code) return
    showToast(err?.message || t('networkError'))
  } finally {
    booking.value = false
  }
}

async function submitTip() {
  if (needLogin() || !row.value || tipping.value) return
  const amount = Number(tipForm.amount || 0)
  if (!(amount > 0)) {
    showToast(t('tipAmountRequired'))
    return
  }
  tipping.value = true
  try {
    await api.tip({
      companion_id: row.value.id,
      amount,
      message: tipForm.message || undefined,
    })
    tipOpen.value = false
    showSuccessToast(t('ok'))
  } catch (err) {
    if (err?.msg || err?.code) return
    showToast(err?.message || t('networkError'))
  } finally {
    tipping.value = false
  }
}
</script>

<style scoped>
.detail {
  background:var(--bg-soft);
  min-height:100%
}
.hero-swipe {
  margin:0;
  background:var(--bg-elevated)
}
.hero {
  height:min(56vh,420px);
  background:var(--bg-soft)
}
.hero.solo {
  margin:10px;
  border-radius:6px;
  display:flex;
  align-items:flex-end;
  padding:14px;
  position:relative;
  overflow:hidden;
  box-shadow:0 1px 3px #0000000f
}
.hero-fill {
  position:absolute;
  top:0;
  right:0;
  bottom:0;
  left:0;
  border-radius:inherit;
  height:auto!important;
  min-height:0!important
}
.hero-name {
  color:#fff;
  font-size:20px;
  font-weight:700;
  text-shadow:0 1px 8px rgba(0,0,0,.45)
}
.thumbs {
  display:flex;
  gap:6px;
  overflow-x:auto;
  padding:10px;
  -webkit-overflow-scrolling:touch;
  scrollbar-width:none
}
.thumbs::-webkit-scrollbar {
  display:none
}
.thumb {
  width:48px;
  height:64px;
  padding:0;
  border:1px solid var(--line);
  border-radius:4px;
  overflow:hidden;
  opacity:.55;
  flex-shrink:0;
  background:var(--bg-elevated);
  cursor:pointer
}
.thumb.on {
  opacity:1;
  border-color:var(--gold)
}
.thumb img {
  width:100%;
  height:100%;
  object-fit:cover;
  display:block;
  pointer-events:none
}
.info {
  margin:10px 10px 90px;
  padding:14px;
  border-radius:6px;
  background:var(--bg-elevated);
  box-shadow:0 1px 3px #0000000f
}
.name-row {
  display:flex;
  justify-content:space-between;
  gap:10px;
  align-items:flex-start
}
.name-row h1 {
  margin:0;
  font-size:18px;
  font-weight:700;
  color:var(--ink)
}
.flags {
  display:flex;
  flex-wrap:wrap;
  gap:6px;
  justify-content:flex-end
}
.stats {
  margin:6px 0 0;
  color:var(--muted);
  font-size:12px
}
.kv {
  margin:12px 0;
  display:grid;
  gap:0
}
.kv>div {
  display:flex;
  justify-content:space-between;
  gap:12px;
  border-bottom:1px solid var(--line);
  padding:10px 0
}
.kv dt {
  color:var(--muted);
  font-size:12px
}
.kv dd {
  margin:0;
  font-size:13px;
  color:var(--ink)
}
.kv .price {
  color:var(--gold);
  font-weight:650
}
.intro {
  margin:12px 0 0;
  line-height:1.75;
  color:var(--ink);
  font-size:14px
}
.actions {
  position:fixed;
  bottom:0;
  z-index:20;
  display:grid;
  grid-template-columns:1fr 1.25fr;
  gap:8px;
  padding:10px 10px calc(10px + var(--safe-bottom));
  background:var(--bg-elevated);
  border-top:1px solid var(--line);
  box-sizing:border-box
}
.actions.single {
  grid-template-columns:1fr
}
.sheet-title {
  margin:0 0 12px;
  font-size:16px;
  font-weight:700;
  text-align:center;
  color:var(--ink)
}
.sheet-price {
  margin:10px 0 14px;
  color:var(--gold);
  font-weight:650
}
.sheet-btn {
  width:100%;
  border-radius:4px!important;
  background:var(--gold)!important;
  color:#fff!important;
  box-shadow:none!important
}
.tip-presets {
  margin:8px 0 14px;
  gap:6px
}
.tip-presets .chip {
  border-radius:4px!important;
  border:1px solid var(--line);
  background:var(--bg-soft);
  color:var(--ink)
}

</style>
