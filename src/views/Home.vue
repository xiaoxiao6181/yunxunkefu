<template>
  <div class="home">
    <header class="top">
      <div class="brand">
        <BrandMark size="sm" />
        <div class="brand-txt">
          <p class="eyebrow">{{ t('brandSub') }}</p>
          <h1>{{ brand }}</h1>
        </div>
      </div>
      <div class="top-acts">
        <div class="act-bar">
          <button type="button" class="act-btn" :aria-label="t('theme')" @click="toggle">
            <AppIcon :name="isDark ? 'sun' : 'moon'" :size="18" />
          </button>
          <span class="act-sep" aria-hidden="true"></span>
          <button type="button" class="act-btn" :aria-label="t('language')" @click="langRef?.open()">
            <AppIcon name="language" :size="18" />
          </button>
          <span class="act-sep" aria-hidden="true"></span>
          <button type="button" class="act-btn" :aria-label="t('notice')" @click="$router.push('/notices')">
            <AppIcon name="notice" :size="18" />
          </button>
        </div>
      </div>
    </header>
    <section v-if="loading" class="banner-wrap">
      <i class="xy-skel hero" aria-hidden="true"></i>
    </section>
    <section v-else class="banner-wrap content-in">
      <van-swipe
        ref="swipeRef"
        class="banner"
        :autoplay="4800"
        :duration="720"
        :touchable="true"
        :show-indicators="false"
        lazy-render
        @change="onSwipe"
      >
        <van-swipe-item v-for="(slide, index) in slides" :key="slide.key">
          <button type="button" class="slide" :class="{ on: slideIndex === index }" @click="openSlide(slide)">
            <SoftImg fill :src="slide.image" :priority="index === 0" :lazy="index > 0" img-class="slide-img" />
            <span class="slide-veil"></span>
            <span class="slide-shine" aria-hidden="true"></span>
            <span class="slide-copy">
              <em v-if="slide.eyebrow">{{ slide.eyebrow }}</em>
              <strong v-if="slide.title">{{ slide.title }}</strong>
              <small v-if="slide.sub">{{ slide.sub }}</small>
            </span>
          </button>
        </van-swipe-item>
      </van-swipe>
      <div class="banner-dots" role="tablist" :aria-label="t('bannerDots')">
        <button
          v-for="(slide, index) in slides"
          :key="slide.key + '-dot'"
          type="button"
          class="dot"
          :class="{ on: slideIndex === index }"
          :aria-label="slide.title || String(index + 1)"
          @click="goDot(index)"
        ></button>
      </div>
    </section>
    <div v-if="loading" class="xy-skel mq" aria-hidden="true"></div>
    <MarqueeBar v-else placement="home" />
    <nav class="quick" :aria-label="t('shortcuts')">
      <button type="button" class="q" @click="$router.push('/companions')">
        <span class="q-ico tone-a"><AppIcon name="companions" :size="22" /></span>
        <span>{{ t('companions') }}</span>
      </button>
      <button type="button" class="q" @click="$router.push('/videos')">
        <span class="q-ico tone-b"><AppIcon name="videos" :size="22" /></span>
        <span>{{ t('videos') }}</span>
      </button>
      <button type="button" class="q" @click="$router.push('/discover')">
        <span class="q-ico tone-c"><AppIcon name="discover" :size="22" /></span>
        <span>{{ t('discover') }}</span>
      </button>
      <button type="button" class="q" @click="$router.push('/service')">
        <span class="q-ico tone-d"><AppIcon name="service" :size="22" /></span>
        <span>{{ t('service') }}</span>
      </button>
    </nav>
    <section v-if="regions.length" class="block">
      <div class="block-head">
        <h2>{{ t('destinations') }}</h2>
      </div>
      <div class="chips">
        <button v-for="item in regions" :key="item.id" type="button" class="chip" @click="goRegion(item.id)">
          {{ pickField(locale, item, 'name') }}
        </button>
      </div>
    </section>
    <section class="block">
      <div class="block-head">
        <h2>{{ t('recommended') }}</h2>
        <button type="button" class="more" @click="$router.push('/companions')">{{ t('viewAll') }}</button>
      </div>
      <div v-if="loading" class="xy-skel-grid" aria-hidden="true">
        <i v-for="n in 4" :key="n" class="xy-skel thumb"></i>
      </div>
      <div v-else class="grid-2 content-in">
        <button v-for="item in cards" :key="item.id" type="button" class="person-card" @click="$router.push(`/companion/${item.id}`)">
          <div class="cover">
            <SoftImg v-if="item.avatar" fill :src="media(item.avatar)" lazy img-class="cover-img" />
            <span v-if="item.is_certified" class="badge">{{ t('certified') }}</span>
            <span class="cover-name">{{ pickName(locale, item, 'name', regionOf(item)) }}</span>
          </div>
          <div class="meta">
            <p>
              {{ bodyLine(item) }}
              <template v-if="item.age"> · {{ item.age }}</template>
            </p>
            <em v-if="priceOn && moneyText(item)">{{ moneyText(item) }}</em>
          </div>
        </button>
      </div>
      <div v-if="!loading && !cards.length" class="empty-soft">{{ t('noResult') }}</div>
    </section>
    <LangSwitch ref="langRef" variant="hidden" persist />
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { api, media } from '@/api'
import { bodyLine, moneyText, pickField, pickName, siteName } from '@/i18n'
import { useUserStore } from '@/stores/user'
import { useTheme } from '@/theme'
import AppIcon from '@/components/AppIcon.vue'
import BrandMark from '@/components/BrandMark.vue'
import LangSwitch from '@/components/LangSwitch.vue'
import MarqueeBar from '@/components/MarqueeBar.vue'
import SoftImg from '@/components/SoftImg.vue'

const { t, locale } = useI18n()
const user = useUserStore()
const router = useRouter()
const { isDark, toggle } = useTheme()
const langRef = ref(null)
const regions = ref([])
const companions = ref([])
const macauList = ref([])
const bannerRows = ref([])
const loading = ref(true)
const slideIndex = ref(0)
const swipeRef = ref(null)
const brand = computed(() => siteName(locale.value, user.config) || t('siteNameFallback'))
const priceOn = computed(() => {
  const flag = user.config?.companion_price_enabled
  if (!Object.keys(user.config || {}).length || flag == null || flag === '') return false
  const value = String(flag).toLowerCase()
  return value === '1' || value === 'true' || value === 'on'
})

function sample(list) {
  if (!list.length) return []
  const indexes = list.length >= 3
    ? [0, Math.floor(list.length / 3), Math.floor(list.length * 2 / 3)]
    : [0, 0, 0]
  return indexes.map((index) => list[Math.min(index, list.length - 1)] || list[0])
}

const featuredIds = computed(() => {
  const ids = new Set()
  const people = macauList.value.filter((item) => media(item.avatar || item.cover))
  for (const item of sample(people)) {
    const id = Number(item?.id || 0)
    if (id > 0) ids.add(id)
  }
  return ids
})
const cards = computed(() => {
  const used = featuredIds.value
  const rest = companions.value.filter((item) => !used.has(Number(item.id)))
  return (rest.length ? rest : companions.value).slice(0, 8)
})

function isMacau(item) {
  const text = [item?.name, item?.name_zh, item?.name_tw, item?.name_en, item?.name_ja, item?.name_ko]
    .map((part) => String(part || ''))
    .join(' ')
  return /澳|Macau|Macao|マカオ|마카오/i.test(text)
}

const designBanners = computed(() => [
  {
    key: 'design-welcome',
    image: '/brand/banners/welcome.jpg',
    eyebrow: t('eyebrowMacau'),
    title: t('bannerWelcomeTitle'),
    sub: t('bannerWelcomeSub'),
    link: '/companions?region_id=6',
  },
  {
    key: 'design-night',
    image: '/brand/banners/night.jpg',
    eyebrow: t('eyebrowTonight'),
    title: t('bannerNightTitle'),
    sub: t('bannerNightSub'),
    link: '/companions?region_id=6',
  },
  {
    key: 'design-city',
    image: '/brand/banners/city.jpg',
    eyebrow: t('eyebrowCities'),
    title: t('bannerCityTitle'),
    sub: t('bannerCitySub'),
    link: '/companions?region_id=6',
  },
])
const photoBanners = computed(() => {
  const people = macauList.value.filter((item) => media(item.avatar || item.cover))
  const picked = sample(people)
  if (!picked.length) return []
  const copy = [
    { eyebrow: t('eyebrowMacau'), title: t('bannerWelcomeTitle'), sub: t('bannerWelcomeSub') },
    { eyebrow: t('eyebrowTonight'), title: t('bannerNightTitle'), sub: t('bannerNightSub') },
    { eyebrow: t('eyebrowCities'), title: t('bannerCityTitle'), sub: t('bannerCitySub') },
  ]
  return copy.map((item, index) => {
    const person = picked[index] || picked[0]
    const name = pickName(locale.value, person, 'name', regionOf(person))
    return {
      key: `macau-${person.id}-${index}`,
      image: media(person.avatar || person.cover),
      eyebrow: item.eyebrow,
      title: item.title,
      sub: name ? `${item.sub} · ${name}` : item.sub,
      link: `/companion/${person.id}`,
    }
  })
})
const remoteBanners = computed(() => bannerRows.value.flatMap((item) => {
  const image = media(item?.image)
  if (!image) return []
  return [{
    key: `banner-${item.id}`,
    image,
    eyebrow: '',
    title: pickField(locale.value, item, 'title'),
    sub: '',
    link: String(item.link || '').trim(),
  }]
}))
const slides = computed(() => {
  if (remoteBanners.value.length) return remoteBanners.value
  return photoBanners.value.length ? photoBanners.value : designBanners.value
})

watch(slides, () => {
  slideIndex.value = 0
})

function regionOf(item) {
  return regions.value.find((row) => row.id === item.region_id)
}

function goRegion(id) {
  router.push({ path: '/companions', query: { region_id: String(id) } })
}

function onSwipe(index) {
  slideIndex.value = index
}

function goDot(index) {
  slideIndex.value = index
  swipeRef.value?.swipeTo?.(index)
}

function openSlide(slide) {
  const link = String(slide.link || '').trim()
  if (!link) return
  if (link.startsWith('/')) router.push(link)
  else window.open(link, '_blank', 'noopener,noreferrer')
}

onMounted(async () => {
  try {
    user.fetchConfig()
    const settled = await Promise.allSettled([
      api.regions(),
      api.companions({ limit: 24 }),
      api.banners(),
    ])
    const regionRes = settled[0]
    const companionRes = settled[1]
    const bannerRes = settled[2]
    if (regionRes.status === 'fulfilled') regions.value = regionRes.value?.data || []
    if (companionRes.status === 'fulfilled') companions.value = companionRes.value?.data?.list || []
    if (bannerRes.status === 'fulfilled') {
      const data = bannerRes.value?.data
      bannerRows.value = Array.isArray(data) ? data : []
    }
    const macau = regions.value.find(isMacau)
    const macauId = Number(macau?.id || 0)
    if (macauId > 0) {
      try {
        const res = await api.companions({ region_id: macauId, limit: 12 })
        macauList.value = res?.data?.list || []
      } catch {
        /* keep the designed banners */
      }
    }
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.home {
  min-height:100%;
  padding-bottom:12px
}
.top {
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:12px;
  padding:calc(10px + env(safe-area-inset-top,0px)) 14px 8px
}
.brand {
  display:flex;
  align-items:flex-start;
  gap:10px;
  min-width:0
}
.brand-txt {
  min-width:0
}
.eyebrow {
  margin:0;
  font-size:10px;
  letter-spacing:.16em;
  text-transform:uppercase;
  color:var(--gold)
}
.brand-txt h1 {
  margin:2px 0 0;
  font-size:17px;
  font-weight:700;
  letter-spacing:.04em;
  white-space:nowrap;
  overflow:hidden;
  text-overflow:ellipsis
}
.top-acts {
  flex:0 0 auto;
  align-self:flex-start
}
.act-bar {
  display:flex;
  align-items:center;
  padding:3px 4px;
  border-radius:10px;
  background:var(--bg-elevated);
  border:1px solid var(--line);
  box-shadow:0 1px 3px #0000000f
}
.act-btn {
  width:34px;
  height:34px;
  border:0;
  border-radius:8px;
  background:transparent;
  color:var(--gold);
  display:inline-flex;
  align-items:center;
  justify-content:center;
  cursor:pointer;
  padding:0
}
.act-btn:active {
  background:var(--gold-soft)
}
.act-btn .app-icon {
  color:var(--gold)!important;
  display:block
}
.act-sep {
  width:1px;
  height:16px;
  background:var(--line);
  flex:0 0 auto
}
.banner-wrap {
  position:relative;
  padding:4px 14px 0
}
.banner {
  border-radius:var(--radius);
  overflow:hidden;
  box-shadow:var(--shadow);
  border:1px solid var(--line)
}
.banner .van-swipe__track {
  transition-timing-function:cubic-bezier(.22,.82,.24,1)!important
}
.slide {
  position:relative;
  display:block;
  width:100%;
  height:176px;
  padding:0;
  border:0;
  background:var(--cover-grad);
  cursor:pointer;
  overflow:hidden
}
.slide .soft-img {
  position:absolute;
  top:0;
  right:0;
  bottom:0;
  left:0
}
.slide-img {
  width:100%;
  height:100%;
  object-fit:cover;
  object-position:center 18%;
  display:block;
  transform:scale(1.12);
  transition:transform 4.8s cubic-bezier(.22,.7,.25,1),filter .7s ease;
  filter:saturate(1.05) brightness(.9);
  will-change:transform
}
.slide.on .slide-img {
  transform:scale(1);
  filter:saturate(1.06) brightness(1)
}
.slide-veil {
  position:absolute;
  top:0;
  right:0;
  bottom:0;
  left:0;
  background:linear-gradient(105deg,rgba(12,10,14,.72) 0%,rgba(12,10,14,.28) 46%,transparent 72%),linear-gradient(180deg,transparent 42%,rgba(8,6,10,.55));
  pointer-events:none
}
.slide-shine {
  position:absolute;
  top:0;
  right:0;
  bottom:0;
  left:0;
  pointer-events:none;
  background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.18) 48%,transparent 62%);
  transform:translate(-120%);
  opacity:0
}
.slide.on .slide-shine {
  animation:slideShine-eaf41de8 1.1s cubic-bezier(.22,.8,.25,1) .12s both
}
.slide-copy {
  position:absolute;
  left:14px;
  right:48px;
  bottom:16px;
  z-index:1;
  display:flex;
  flex-direction:column;
  align-items:flex-start;
  gap:4px;
  text-align:left;
  color:#fff;
  text-shadow:0 2px 14px rgba(0,0,0,.45);
  opacity:0;
  transform:translateY(14px);
  transition:opacity .45s ease,transform .55s cubic-bezier(.22,.82,.24,1)
}
.slide.on .slide-copy {
  opacity:1;
  transform:none;
  transition-delay:.12s
}
.slide-copy em {
  font-style:normal;
  font-size:10px;
  letter-spacing:.18em;
  text-transform:uppercase;
  color:var(--accent);
  opacity:.95
}
.slide-copy strong {
  font-size:18px;
  font-weight:700;
  letter-spacing:.04em;
  line-height:1.25
}
.slide-copy small {
  font-size:12px;
  opacity:.88;
  line-height:1.4
}
.banner-dots {
  position:absolute;
  right:24px;
  bottom:14px;
  z-index:2;
  display:flex;
  gap:6px;
  align-items:center
}
.dot {
  width:7px;
  height:7px;
  border-radius:999px;
  border:0;
  padding:0;
  background:#ffffff6b;
  cursor:pointer;
  transition:width .45s cubic-bezier(.22,.82,.24,1),background .35s ease
}
.dot.on {
  width:18px;
  background:var(--gold)
}
@keyframes slideShine-eaf41de8 {
  0% {
    transform:translate(-120%);
    opacity:0
  }
  30% {
    opacity:.85
  }
  to {
    transform:translate(120%);
    opacity:0
  }
}
@media (prefers-reduced-motion: reduce) {
  .slide-img,.slide-copy,.dot {
    transition:none!important
  }
  .slide.on .slide-shine {
    animation:none
  }
  .banner .van-swipe__track {
    transition-timing-function:ease!important
  }
}
.quick {
  display:grid;
  grid-template-columns:repeat(4,1fr);
  gap:8px;
  padding:14px 14px 4px
}
.q {
  display:flex;
  flex-direction:column;
  align-items:center;
  gap:6px;
  padding:10px 4px;
  border:0;
  background:transparent;
  color:var(--ink);
  font-size:12px;
  cursor:pointer
}
.q-ico {
  width:46px;
  height:46px;
  border-radius:14px;
  display:grid;
  place-items:center;
  color:var(--gold);
  box-shadow:0 2px 8px #c9a86a24;
  border:1px solid transparent
}
.q-ico.tone-a {
  background:linear-gradient(145deg,#f5ebe0,#ead9c4)
}
.q-ico.tone-b {
  background:linear-gradient(145deg,#f0e4d4,#e5d4bc)
}
.q-ico.tone-c {
  background:linear-gradient(145deg,#f3e8dc,#e8d6c0)
}
.q-ico.tone-d {
  background:linear-gradient(145deg,#efe6d8,#e2d2bc)
}
html[data-theme=dark] .q-ico.tone-a,html[data-theme=dark] .q-ico.tone-b,html[data-theme=dark] .q-ico.tone-c,html[data-theme=dark] .q-ico.tone-d {
  background:var(--gold-soft);
  border-color:var(--line-strong);
  box-shadow:none
}
.block {
  padding:12px 14px 4px
}
.block-head {
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:10px;
  margin-bottom:10px
}
.block-head h2 {
  margin:0;
  font-size:16px;
  font-weight:700
}
.more {
  border:0;
  background:transparent;
  color:var(--gold);
  font-size:12px;
  cursor:pointer;
  flex:0 0 auto;
  padding-top:2px
}
.chips {
  display:flex;
  gap:8px;
  overflow-x:auto;
  padding-bottom:4px;
  -webkit-overflow-scrolling:touch
}
.chips .chip {
  flex:0 0 auto;
  cursor:pointer
}
.cover-img {
  width:100%;
  height:100%;
  object-fit:cover
}
.badge {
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
.person-card {
  padding:0;
  text-align:left;
  cursor:pointer;
  border:0
}

</style>
