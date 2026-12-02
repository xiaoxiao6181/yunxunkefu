<template>
  <Teleport to="body">
    <div class="player-page cinema" :class="{ landscape }">
      <div ref="stageRef" class="stage">
        <video
          v-show="row?.url"
          ref="player"
          class="player"
          playsinline
          webkit-playsinline
          x5-playsinline
          x5-video-player-type="h5-page"
          x5-video-player-fullscreen="true"
          x5-video-orientation="landscape"
          preload="auto"
          :poster="poster"
          @timeupdate="onTime"
          @play="onPlay"
          @pause="onPause"
          @waiting="onWaiting"
          @playing="onPlaying"
          @loadeddata="onLoadedData"
          @loadedmetadata="onLoadedMeta"
          @canplay="onCanPlay"
          @seeking="clampSeek"
          @seeked="onSeeked"
          @click="toggleChrome"
        />
        <div v-if="loading" class="layer center">
          <van-loading color="#C9A86A" size="28" />
        </div>
        <div v-if="buffering && row?.url && !gate" class="layer center soft">
          <van-loading color="#C9A86A" size="24" />
        </div>
        <div class="chrome" :class="{ hide: chromeHidden && !gate && !loading }">
          <div class="top">
            <button type="button" class="icon-btn" @click="closeAndBack">‹</button>
            <div class="title-wrap">
              <strong>{{ pickField(locale, row, 'title') || t('videos') }}</strong>
              <span v-if="hint">{{ hint }}</span>
            </div>
            <button type="button" class="icon-btn text" :disabled="!row?.url" @click="toggleFullscreen">
              {{ fullscreen ? t('exitFullscreen') : t('fullscreen') }}
            </button>
          </div>
          <div v-if="row?.url && !gate" class="bottom">
            <input
              class="seek"
              type="range"
              :min="skip"
              :max="Math.max(skip + 1, duration)"
              step="0.1"
              :value="Math.max(skip, current)"
              @input="onSeekInput"
            />
            <div class="controls">
              <button type="button" class="ctrl" @click="togglePlay">{{ playing ? '❚❚' : '▶' }}</button>
              <span class="time">{{ formatTime(current) }} / {{ formatTime(duration) }}</span>
              <button type="button" class="ctrl" @click="toggleMute">{{ muted ? '🔇' : '🔊' }}</button>
              <button type="button" class="ctrl" @click="toggleFullscreen">⛶</button>
            </div>
            <p v-if="rotateHint" class="hint">{{ t('rotateForLandscape') }}</p>
          </div>
        </div>
        <div v-if="!loading && row?.url && !playing && !gate && !buffering" class="layer center soft play-hint" @click="togglePlay">
          <span class="big-play" aria-hidden="true">▶</span>
        </div>
        <div v-if="gate" class="layer mask">
          <div class="gate">
            <strong class="gate-title">{{ t('videos') }}</strong>
            <p>{{ gate }}</p>
            <p v-if="row?.need_purchase" class="price">{{ t('currencySymbol') }}{{ row.price }}</p>
            <button v-if="row?.need_purchase" type="button" class="gate-btn" :disabled="buying" @click="buy">{{ t('buyNow') }}</button>
            <button v-else type="button" class="gate-btn ghost" @click="closeAndBack">{{ t('back') }}</button>
          </div>
        </div>
        <div v-else-if="!loading && !row?.url && row?.need_purchase" class="layer mask">
          <div class="gate">
            <strong class="gate-title">{{ t('videos') }}</strong>
            <p>{{ t('buyToPlay') }}</p>
            <p class="price">{{ t('currencySymbol') }}{{ row.price }}</p>
            <button type="button" class="gate-btn" :disabled="buying" @click="buy">{{ t('buyNow') }}</button>
          </div>
        </div>
        <div v-else-if="!loading && !row?.url && row?.need_vip" class="layer mask">
          <div class="gate">
            <strong class="gate-title">{{ t('videos') }}</strong>
            <p>{{ t('vipRequired') }}</p>
            <button type="button" class="gate-btn" @click="openVip">{{ t('vip') }}</button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { showFailToast, showSuccessToast } from 'vant'
import { api, media } from '@/api'
import { pickField } from '@/i18n'
import { useUserStore } from '@/stores/user'

const SKIP_SECONDS = 30
const { t, locale } = useI18n()
const route = useRoute()
const router = useRouter()
const user = useUserStore()
const row = ref(null)
const player = ref(null)
const stageRef = ref(null)
const gate = ref('')
const loading = ref(true)
const buying = ref(false)
const buffering = ref(false)
const playing = ref(false)
const muted = ref(false)
const current = ref(0)
const duration = ref(0)
const chromeHidden = ref(false)
const fullscreen = ref(false)
const rotateHint = ref(false)
const landscape = ref(false)
let hls = null
let watched = 0
let lastTime = 0
let reporting = false
let hideTimer = null
let oriented = false
let resumed = false
let seekingSkip = false
let booting = false
let bootLock = false
let cancelBoot = null
const skip = computed(() => Math.max(0, SKIP_SECONDS))
const poster = computed(() => media(row.value?.cover) || '')
const hint = computed(() => {
  const item = row.value
  if (!item) return ''
  if (Number(item.daily_remain) >= 0 && Number(item.daily_limit) > 0) {
    return t('watchRemain', { n: Math.max(0, Math.ceil(Number(item.daily_remain) / 60)) })
  }
  if (Number(item.need_purchase) === 1 && Number(item.preview_seconds) > 0 && item.url) {
    return t('previewHint', { n: Number(item.preview_seconds) })
  }
  return ''
})

function isShort(video) {
  const limit = skip.value
  if (limit <= 0) return true
  const length = Number(video.duration)
  return Number.isFinite(length) && length > 0 && length <= limit + 1
}

function bufferedAhead(video, time, ahead = 1.2) {
  try {
    const ranges = video.buffered
    for (let i = 0; i < ranges.length; i++) {
      if (ranges.start(i) <= time + 0.35 && ranges.end(i) >= time + ahead) return true
    }
  } catch {
    /* ignore detached media */
  }
  return video.readyState >= 3
}

function waitEvent(video, name, ms) {
  return new Promise((resolve) => {
    let done = false
    const finish = (value) => {
      if (done) return
      done = true
      video.removeEventListener(name, onEvent)
      window.clearTimeout(timer)
      resolve(value)
    }
    const onEvent = () => finish(true)
    const timer = window.setTimeout(() => finish(false), ms)
    video.addEventListener(name, onEvent, { once: true })
  })
}

function sleep(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

function clearCancel() {
  cancelBoot?.()
  cancelBoot = null
}

function clampSeek() {
  const video = player.value
  if (!video || seekingSkip || booting) return
  const skipAt = skip.value
  if (skipAt <= 0 || isShort(video)) return
  if ((Number(video.currentTime) || 0) >= skipAt - 0.05) {
    if (!resumed) resumed = true
    return
  }
  seekingSkip = true
  try {
    video.currentTime = skipAt
    current.value = skipAt
    lastTime = skipAt
  } catch {
    /* seek can throw before metadata */
  } finally {
    seekingSkip = false
  }
}

function jumpToSkip() {
  const video = player.value
  if (!video || booting || resumed) return
  const skipAt = skip.value
  if (skipAt <= 0 || isShort(video)) {
    resumed = true
    return
  }
  try {
    if ((Number(video.currentTime) || 0) < skipAt - 0.05) video.currentTime = skipAt
    const now = Number(video.currentTime) || 0
    if (now >= skipAt - 0.5) {
      current.value = Math.max(now, skipAt)
      lastTime = current.value
      resumed = true
    }
  } catch {
    /* ignore */
  }
}

async function bootPlay() {
  const video = player.value
  if (!video || bootLock) return
  bootLock = true
  booting = true
  buffering.value = true
  const skipAt = skip.value
  try {
    if (video.readyState < 1) {
      await Promise.race([
        waitEvent(video, 'loadedmetadata', 8000),
        new Promise((resolve) => {
          cancelBoot = () => resolve(true)
        }),
      ])
    }
    if (video.duration && Number.isFinite(video.duration)) duration.value = video.duration
    if (skipAt <= 0 || isShort(video)) {
      resumed = true
    } else {
      if ((Number(video.currentTime) || 0) < skipAt - 0.35) {
        const seeked = waitEvent(video, 'seeked', 5000)
        try {
          video.currentTime = skipAt
        } catch {
          /* ignore */
        }
        await seeked
      }
      const deadline = Date.now() + 3500
      while (Date.now() < deadline) {
        const at = Math.max(skipAt, Number(video.currentTime) || skipAt)
        if (bufferedAhead(video, at, 1) || video.readyState >= 3) break
        await sleep(100)
      }
      if ((Number(video.currentTime) || 0) < skipAt - 0.5) {
        try {
          video.currentTime = skipAt
        } catch {
          /* ignore */
        }
        await waitEvent(video, 'seeked', 2000)
      }
      current.value = Math.max(Number(video.currentTime) || skipAt, skipAt)
      lastTime = current.value
      resumed = true
    }
    await video.play().catch(() => {})
  } finally {
    booting = false
    bootLock = false
    if (video.readyState >= 3 || bufferedAhead(video, Number(video.currentTime) || skipAt, 0.6)) buffering.value = false
  }
}

function onWaiting() {
  buffering.value = true
}

function onLoadedData() {
  if (!booting) buffering.value = false
  clearCancel()
}

function onLoadedMeta() {
  const video = player.value
  if (video?.duration && Number.isFinite(video.duration)) duration.value = video.duration
  clearCancel()
}

function onCanPlay() {
  if (booting) return
  if (!resumed) jumpToSkip()
  buffering.value = false
}

function onSeeked() {
  if (booting) return
  clampSeek()
}

function onPlaying() {
  if (booting) return
  buffering.value = false
  if (resumed) clampSeek()
  else jumpToSkip()
}

function formatTime(value) {
  const seconds = Math.max(0, Math.floor(value || 0))
  const minutes = Math.floor(seconds / 60)
  const rest = seconds % 60
  return `${minutes}:${String(rest).padStart(2, '0')}`
}

function isHls(url) {
  return /\.m3u8(\?|#|$)/i.test(url) || /\/m3u8\//i.test(url)
}

function loadHls() {
  const win = window
  if (win.Hls) return Promise.resolve(win.Hls)
  return new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-hls]')
    if (existing) {
      existing.addEventListener('load', () => resolve(win.Hls), { once: true })
      existing.addEventListener('error', () => reject(new Error('hls')), { once: true })
      return
    }
    const script = document.createElement('script')
    script.src = 'https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js'
    script.async = true
    script.dataset.hls = '1'
    script.onload = () => resolve(win.Hls)
    script.onerror = () => reject(new Error('hls'))
    document.head.appendChild(script)
  })
}

function destroyHls() {
  try {
    hls?.destroy?.call(hls)
  } catch {
    /* ignore */
  }
  hls = null
}

async function attach(url) {
  destroyHls()
  resumed = false
  booting = false
  bootLock = false
  cancelBoot = null
  buffering.value = true
  await nextTick()
  const video = player.value
  if (!video) return
  const src = media(url) || url
  const skipAt = skip.value
  try {
    if (isHls(src)) {
      if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = src
      } else {
        const Hls = await loadHls()
        if (Hls?.isSupported?.call(Hls)) {
          hls = new Hls({
            enableWorker: true,
            startPosition: skipAt > 0 ? skipAt : -1,
            maxBufferLength: 36,
            maxMaxBufferLength: 72,
            maxBufferHole: 0.8,
            nudgeMaxRetry: 5,
            startFragPrefetch: true,
            lowLatencyMode: false,
          })
          hls.loadSource(src)
          hls.attachMedia(video)
          hls.on(Hls.Events.ERROR, (_event, data) => {
            if (data?.fatal && data.type === Hls.ErrorTypes?.NETWORK_ERROR) {
              try {
                hls?.startLoad()
              } catch {
                /* ignore */
              }
            }
          })
          hls.on(Hls.Events.MANIFEST_PARSED, () => {
            clearCancel()
            try {
              if (skipAt > 0 && (video.currentTime || 0) < skipAt - 0.5) video.currentTime = skipAt
            } catch {
              /* ignore */
            }
          })
          hls.on(Hls.Events.MEDIA_ATTACHED, () => clearCancel())
        } else {
          video.src = src
        }
      }
    } else {
      video.src = src
    }
  } catch {
    video.src = src
  }
}

function scheduleHide() {
  chromeHidden.value = false
  if (hideTimer) window.clearTimeout(hideTimer)
  hideTimer = window.setTimeout(() => {
    if (playing.value && !gate.value) chromeHidden.value = true
  }, 2800)
}

function toggleChrome() {
  chromeHidden.value = !chromeHidden.value
  if (!chromeHidden.value) scheduleHide()
}

function togglePlay() {
  const video = player.value
  if (!video) return
  if (video.paused) {
    if (!resumed && !booting) {
      bootPlay()
      return
    }
    video.play().catch(() => {})
  } else {
    video.pause()
  }
}

function toggleMute() {
  const video = player.value
  if (!video) return
  video.muted = !video.muted
  muted.value = video.muted
}

function onSeekInput(event) {
  const video = player.value
  if (!video) return
  const skipAt = skip.value
  const next = Math.max(skipAt, Number(event.target.value) || skipAt)
  video.currentTime = next
  current.value = next
  lastTime = next
  scheduleHide()
}

function syncOrientation() {
  const landscapeNow = window.matchMedia('(orientation: landscape)').matches
  landscape.value = landscapeNow
  if (landscapeNow) rotateHint.value = false
  else if (fullscreen.value && document.body.classList.contains('video-landscape-fs')) rotateHint.value = true
}

async function exitFullscreen() {
  document.body.classList.remove('video-landscape-fs')
  if (document.fullscreenElement) {
    try {
      await document.exitFullscreen()
    } catch {
      /* ignore */
    }
  }
  try {
    screen.orientation?.unlock?.()
  } catch {
    /* ignore */
  }
  fullscreen.value = false
  rotateHint.value = false
  syncOrientation()
}

async function lockLandscape() {
  try {
    const orientation = screen.orientation
    if (orientation?.lock) {
      await orientation.lock('landscape')
      rotateHint.value = false
      return
    }
  } catch {
    /* ignore */
  }
  rotateHint.value = window.matchMedia('(orientation: portrait)').matches
}

async function closeAndBack() {
  exitFullscreen()
  router.back()
}

async function toggleFullscreen() {
  const stage = stageRef.value
  const video = player.value
  if (document.fullscreenElement || document.body.classList.contains('video-landscape-fs') || fullscreen.value) {
    await exitFullscreen()
    scheduleHide()
    return
  }
  let entered = false
  if (video && typeof video.webkitEnterFullscreen === 'function') {
    try {
      video.webkitEnterFullscreen()
      fullscreen.value = true
      entered = true
    } catch {
      /* try the standard API */
    }
  }
  if (!entered && video?.requestFullscreen) {
    try {
      await video.requestFullscreen()
      fullscreen.value = true
      entered = true
      await lockLandscape()
    } catch {
      /* try the stage */
    }
  }
  if (!entered && stage?.requestFullscreen) {
    try {
      await stage.requestFullscreen()
      fullscreen.value = true
      entered = true
      await lockLandscape()
    } catch {
      /* fall back to a body class */
    }
  }
  if (!entered) {
    document.body.classList.add('video-landscape-fs')
    fullscreen.value = true
    rotateHint.value = window.matchMedia('(orientation: portrait)').matches
  }
  scheduleHide()
}

let loadSeq = 0
async function load() {
  const seq = ++loadSeq
  const id = route.params.id
  loading.value = true
  gate.value = ''
  resumed = false
  booting = false
  bootLock = false
  watched = 0
  lastTime = 0
  try {
    const res = await api.videoDetail(id)
    if (seq !== loadSeq) return
    row.value = res.data
    if (row.value?.url) {
      await attach(String(row.value.url))
      if (seq !== loadSeq) return
      await nextTick()
      if (seq !== loadSeq) return
      await bootPlay()
    }
  } finally {
    if (seq === loadSeq) {
      loading.value = false
      scheduleHide()
    }
  }
}

async function buy() {
  if (buying.value) return
  if (!user.isLogin) {
    router.push({ path: '/login', query: { redirect: route.fullPath } })
    return
  }
  buying.value = true
  try {
    await api.videoPurchase({ video_id: Number(route.params.id) })
    showSuccessToast(t('ok'))
    await load()
  } catch (err) {
    if (err?.msg || err?.code) return
    showFailToast(err?.message || t('networkError'))
  } finally {
    buying.value = false
  }
}

function openVip() {
  if (!user.isLogin) {
    router.push({ path: '/login', query: { redirect: '/mine' } })
    return
  }
  router.push('/mine')
}

function showGate(message) {
  gate.value = message
  chromeHidden.value = false
  const video = player.value
  if (video) video.pause()
}

function onPlay() {
  playing.value = true
  if (!resumed && !booting) jumpToSkip()
  lastTime = player.value?.currentTime || lastTime
  duration.value = player.value?.duration || duration.value
  scheduleHide()
  if (!oriented) {
    oriented = true
    lockLandscape()
  }
}

function onPause() {
  playing.value = false
  chromeHidden.value = false
  report()
}

function onTime() {
  const video = player.value
  const item = row.value
  if (!video || !item) return
  if (!booting) {
    if (resumed) clampSeek()
    else jumpToSkip()
  }
  current.value = Math.max(skip.value, video.currentTime || 0)
  if (video.duration && Number.isFinite(video.duration)) duration.value = video.duration
  const now = video.currentTime || 0
  const delta = now - lastTime
  if (delta > 0 && delta < 4) watched += delta
  lastTime = now
  const preview = Number(item.preview_seconds || 0)
  const previewEnd = skip.value + preview
  if (Number(item.need_purchase) === 1 && preview > 0 && now >= previewEnd - 0.05) {
    video.currentTime = previewEnd
    showGate(t('previewEnded'))
    return
  }
  const remain = Number(item.daily_remain)
  if (Number(item.daily_limit) > 0 && remain >= 0 && watched >= remain) {
    showGate(t('dailyWatchLimit'))
    return
  }
  if (watched >= 20) report()
}

async function report(videoId = route.params.id) {
  const seconds = Math.floor(watched)
  if (seconds < 1 || reporting) return
  if (!user.token || Number(user.profile?.id || 0) === 0 || user.profile?.is_guest) {
    watched = 0
    return
  }
  if (buffering.value) return
  watched -= seconds
  reporting = true
  try {
    const res = await api.videoWatch({
      seconds,
      video_id: Number(videoId),
    })
    if (row.value && res.data) {
      row.value.daily_used = res.data.daily_used
      row.value.daily_remain = res.data.daily_remain
      row.value.daily_limit = res.data.daily_limit
      if (Number(res.data.daily_limit) > 0 && Number(res.data.daily_remain) <= 0) showGate(t('dailyWatchLimit'))
    }
  } catch {
    watched += seconds
  } finally {
    reporting = false
  }
}

function syncFullscreen() {
  fullscreen.value = !!document.fullscreenElement || document.body.classList.contains('video-landscape-fs')
  if (!document.fullscreenElement && !document.body.classList.contains('video-landscape-fs')) fullscreen.value = false
}

function onWebkitBegin() {
  fullscreen.value = true
  rotateHint.value = false
}

function onWebkitEnd() {
  fullscreen.value = false
  document.body.classList.remove('video-landscape-fs')
  syncOrientation()
}

watch(player, (video, prev) => {
  if (prev) {
    prev.removeEventListener('webkitbeginfullscreen', onWebkitBegin)
    prev.removeEventListener('webkitendfullscreen', onWebkitEnd)
  }
  if (video) {
    video.addEventListener('webkitbeginfullscreen', onWebkitBegin)
    video.addEventListener('webkitendfullscreen', onWebkitEnd)
  }
})

watch(() => route.params.id, (id, prev) => {
  if (prev && String(prev) !== String(id)) report(prev)
  oriented = false
  resumed = false
  booting = false
  bootLock = false
  load()
})

onMounted(async () => {
  document.addEventListener('fullscreenchange', syncFullscreen)
  window.addEventListener('orientationchange', syncOrientation)
  window.addEventListener('resize', syncOrientation)
  syncOrientation()
  document.body.classList.add('video-cinema')
  try {
    await load()
  } catch {
    loading.value = false
  }
})

onUnmounted(() => {
  document.removeEventListener('fullscreenchange', syncFullscreen)
  window.removeEventListener('orientationchange', syncOrientation)
  window.removeEventListener('resize', syncOrientation)
  document.body.classList.remove('video-cinema')
  document.body.classList.remove('video-landscape-fs')
  const video = player.value
  if (video) {
    video.removeEventListener('webkitbeginfullscreen', onWebkitBegin)
    video.removeEventListener('webkitendfullscreen', onWebkitEnd)
  }
  if (hideTimer) window.clearTimeout(hideTimer)
  destroyHls()
  report()
  exitFullscreen()
})
</script>

<style scoped>
.player-page {
  position:fixed;
  top:0;
  right:0;
  bottom:0;
  left:0;
  z-index:40;
  background:#111
}
.stage {
  position:relative;
  width:100%;
  height:100%;
  background:#111;
  overflow:hidden
}
.player {
  width:100%;
  height:100%;
  object-fit:contain;
  background:#111;
  display:block
}
.layer {
  position:absolute;
  top:0;
  right:0;
  bottom:0;
  left:0;
  display:flex;
  flex-direction:column;
  align-items:center;
  justify-content:center;
  gap:10px;
  padding:24px;
  text-align:center;
  color:#fff;
  z-index:3
}
.layer.soft {
  background:#00000059;
  pointer-events:none
}
.play-hint {
  pointer-events:auto;
  cursor:pointer;
  background:transparent
}
.big-play {
  width:64px;
  height:64px;
  border-radius:50%;
  display:grid;
  place-items:center;
  font-size:20px;
  color:#fff;
  margin-left:4px;
  border:0;
  background:#c9a86aeb
}
.mask {
  background:#0000008c
}
.gate {
  width:min(320px,100%);
  padding:18px 16px;
  border-radius:6px;
  background:var(--bg-elevated);
  box-shadow:0 8px 24px #00000040;
  color:var(--ink)
}
.gate-title {
  display:block;
  font-size:15px;
  font-weight:700;
  color:var(--ink);
  margin-bottom:8px
}
.gate p {
  margin:0;
  color:var(--ink);
  font-size:14px;
  line-height:1.5
}
.price {
  color:var(--gold);
  font-size:26px;
  font-weight:700;
  margin:10px 0 12px!important
}
.gate-btn {
  width:100%;
  border:0;
  border-radius:4px;
  padding:12px 16px;
  font-size:14px;
  font-weight:650;
  color:#fff;
  background:var(--gold);
  cursor:pointer
}
.gate-btn.ghost {
  margin-top:8px;
  color:var(--ink);
  background:transparent;
  border:1px solid var(--line)
}
.gate-btn:disabled {
  opacity:.55
}
.chrome {
  position:absolute;
  top:0;
  right:0;
  bottom:0;
  left:0;
  z-index:2;
  display:flex;
  flex-direction:column;
  justify-content:space-between;
  background:linear-gradient(180deg,rgba(0,0,0,.55),transparent 28%,transparent 62%,rgba(0,0,0,.55));
  transition:opacity .2s ease;
  pointer-events:none
}
.chrome.hide {
  opacity:0
}
.chrome>* {
  pointer-events:auto
}
.top,.bottom {
  padding:12px 14px;
  padding-top:calc(12px + env(safe-area-inset-top))
}
.bottom {
  padding-bottom:calc(18px + env(safe-area-inset-bottom))
}
.top {
  display:flex;
  align-items:center;
  gap:10px
}
.title-wrap {
  flex:1;
  min-width:0;
  color:#fff
}
.title-wrap strong {
  display:block;
  font-size:15px;
  line-height:1.3;
  white-space:nowrap;
  overflow:hidden;
  text-overflow:ellipsis
}
.title-wrap span {
  display:block;
  margin-top:2px;
  font-size:11px;
  color:#ffffffb3
}
.icon-btn {
  width:36px;
  height:36px;
  border:0;
  border-radius:4px;
  background:#0006;
  color:#fff;
  font-size:22px;
  line-height:1;
  display:inline-flex;
  align-items:center;
  justify-content:center
}
.icon-btn.text {
  width:auto;
  padding:0 10px;
  font-size:12px
}
.icon-btn:disabled {
  opacity:.4
}
.seek {
  width:100%;
  height:4px;
  margin:0 0 10px;
  accent-color:#C9A86A;
  background:transparent
}
.controls {
  display:flex;
  align-items:center;
  gap:10px;
  color:#fff
}
.ctrl {
  border:0;
  background:#0006;
  color:#fff;
  width:40px;
  height:40px;
  border-radius:4px;
  font-size:14px
}
.time {
  flex:1;
  font-size:12px;
  color:#ffffffbf;
  font-variant-numeric:tabular-nums
}
.hint {
  margin:8px 0 0;
  font-size:12px;
  color:#ffffffb3;
  text-align:center
}
@media (orientation: landscape) {
  .hint {
    display:none
  }
  .player-page.landscape .player,.player-page.landscape .stage {
    width:100vw;
    height:100vh;
    height:100dvh
  }
}
:global(body.video-cinema) {
  overflow:hidden;
  background:#000
}
:global(body.video-cinema #app) {
  max-width:none!important;
  width:100%!important;
  margin:0!important;
  min-height:100vh;
  min-height:100dvh;
  background:#000
}
:global(body.video-landscape-fs) {
  overflow:hidden;
  background:#000
}
:global(body.video-landscape-fs #app) {
  max-width:none!important;
  width:100vw!important;
  height:100vh!important;
  height:100dvh!important;
  margin:0!important;
  background:#000
}
@media (orientation: landscape) {
  :global(body.video-cinema #app), :global(body.video-landscape-fs #app) {
    width:100vw!important;
    height:100vh!important;
    height:100dvh!important
  }
}

</style>
