<template>
  <div class="tip-room acc-page">
    <van-nav-bar fixed placeholder :title="title" left-arrow @click-left="$router.back()">
      <template #right>
        <span v-if="balanceText" class="bal">{{ balanceText }}</span>
      </template>
    </van-nav-bar>
    <div v-if="!ready" class="boot" aria-busy="true">
      <i class="xy-skel hero"></i>
      <i class="xy-skel line title"></i>
      <i class="xy-skel line lead"></i>
    </div>
    <section v-else class="stage">
      <div class="stage-top">
        <div class="status" :class="{ sealed: clock.sealed }">
          <i></i>
          <span>{{ clock.sealed ? t('tipClosed') : t('tipProgress') }}</span>
        </div>
        <button type="button" class="past-btn" :class="{ open: pastOpen }" @click="pastOpen = !pastOpen">
          {{ t('pastData') }}
          <span class="chev" aria-hidden="true"></span>
        </button>
      </div>
      <div class="clock-block" :class="{ sealed: clock.sealed, urgent: remain > 0 && remain <= 10 }">
        <p class="clock-label">{{ t('issueNo') }} · {{ issue?.issue_no || '—' }}</p>
        <strong class="clock">{{ clockText(remain) }}</strong>
        <p class="stage-lead">{{ t('tipRoomLead') }}</p>
      </div>
      <div v-if="lastDice.length" class="stage-foot">
        <span>{{ t('lastOpen') }}</span>
        <b v-for="(face, index) in lastDice" :key="index">{{ face }}</b>
      </div>
    </section>
    <div v-if="ready && pastOpen" class="past-panel">
      <div v-if="pastRows.length" class="past-card">
        <div class="past-head">
          <span>{{ t('issueNo') }}</span>
          <span>{{ t('lastOpen') }}</span>
          <span>{{ t('sumValue') }}</span>
        </div>
        <div v-for="item in pastRows" :key="item.id" class="past-row">
          <em class="past-no">{{ item.no }}</em>
          <div class="past-dice">
            <b v-for="(face, index) in item.dice" :key="index">{{ face }}</b>
          </div>
          <div class="past-meta">
            <strong>{{ item.sum }}</strong>
            <span class="tags">
              <i :class="item.side">{{ item.sideLabel }}</i>
              <i :class="item.parity">{{ item.parityLabel }}</i>
            </span>
          </div>
        </div>
      </div>
      <div v-else class="past-empty">{{ t('empty') }}</div>
    </div>
    <section v-if="ready" class="sec">
      <h2 class="sec-title">{{ t('twoSide') }}</h2>
      <div class="theme-grid">
        <button
          v-for="item in themes"
          :key="item.play_code"
          type="button"
          class="theme"
          :class="[item.tone, { on: selected === item.play_code }]"
          @click="selected = item.play_code"
        >
          <span class="ico" aria-hidden="true">{{ item.mark }}</span>
          <strong>{{ item.label }}</strong>
          <em>×{{ Number(item.odds).toFixed(2) }}</em>
        </button>
      </div>
    </section>
    <section v-if="ready && sumPlays.length" class="sec">
      <h2 class="sec-title">{{ t('sumValue') }}</h2>
      <p class="sum-hint">{{ t('tipSumHint') }}</p>
      <div class="sum-rail">
        <button
          v-for="item in sumPlays"
          :key="item.play_code"
          type="button"
          class="sum-chip"
          :class="{ on: selected === item.play_code }"
          @click="selected = item.play_code"
        >
          <strong>{{ pickField(locale, item, 'name') || item.name }}</strong>
          <em>{{ Number(item.odds).toFixed(1) }}</em>
        </button>
      </div>
    </section>
    <section v-if="ready" class="sec bets-sec">
      <h2 class="sec-title">{{ t('myBets') }}</h2>
      <div class="bets">
        <div v-for="item in bets" :key="item.id" class="bet">
          <div>
            <strong>{{ betLabel(item) }}</strong>
            <p>{{ item.issue_no }} · {{ item.amount }} × {{ item.odds }}</p>
          </div>
          <span class="st" :class="'s' + item.status">{{ betStatus(item.status) }}</span>
        </div>
        <div v-if="!bets.length" class="empty">{{ t('waitOpen') }}</div>
      </div>
    </section>
    <div v-if="ready" class="dock-space" aria-hidden="true"></div>
    <section v-if="ready" class="dock app-fixed-bar">
      <div class="dock-inner">
        <div class="picked">{{ t('tipSelected', { n: selected ? 1 : 0 }) }}</div>
        <div class="chips">
          <button
            v-for="chip in chips"
            :key="chip"
            type="button"
            :class="{ on: Number(amount) === chip }"
            @click="amount = String(chip)"
          >{{ chip }}</button>
        </div>
        <label class="amt-row">
          <span>{{ t('tipPoints') }}</span>
          <input v-model="amount" inputmode="numeric" :placeholder="minHint" />
        </label>
        <button type="button" class="submit" :disabled="clock.sealed || betting" @click="submit">
          {{ clock.sealed ? t('opening') : t('betNow') }}
        </button>
      </div>
    </section>
    <div v-if="phase !== 'off'" class="draw-mask" @click.self="dismissDraw">
      <div class="draw-sheet" :class="phase">
        <div class="draw-body">
          <p class="draw-label">{{ phase === 'reveal' ? t('tipReveal') : t('tipDrawing') }}</p>
          <p v-if="rollIssue" class="draw-no">{{ rollIssue }}</p>
          <div class="draw-dice" :class="{ spin: phase === 'rolling' }">
            <span v-for="(face, index) in dice" :key="index" class="die">{{ face }}</span>
          </div>
          <template v-if="phase === 'reveal' && result">
            <div class="draw-sum">{{ result.sum }}</div>
            <div class="draw-tags">
              <i :class="result.side">{{ result.sideLabel }}</i>
              <i :class="result.parity">{{ result.parityLabel }}</i>
            </div>
            <p class="draw-hint">{{ t('tipNextSoon') }}</p>
          </template>
          <p v-else class="draw-hint">{{ t('opening') }}…</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { showFailToast, showSuccessToast } from 'vant'
import { api } from '@/api'
import { pickField } from '@/i18n'
import { useUserStore } from '@/stores/user'

const THEME = {
  big: { mark: 'R', tone: 'rocket', key: 'playRocket' },
  small: { mark: 'H', tone: 'heart', key: 'playHeart' },
  odd: { mark: 'Y', tone: 'yacht', key: 'playYacht' },
  even: { mark: 'S', tone: 'rose', key: 'playRose' },
}

const { t, locale } = useI18n()
const route = useRoute()
const user = useUserStore()
const lottery = ref(null)
const issue = ref(null)
const plays = ref([])
const history = ref([])
const clock = ref({ remain_bet: 0, remain_open: 0, sealed: false })
const remain = ref(0)
const selected = ref('')
const amount = ref('')
const betting = ref(false)
const ready = ref(false)
const bets = ref([])
const pastOpen = ref(false)
const phase = ref('off')
const dice = ref([1, 2, 3])
const rollIssue = ref('')
const result = ref(null)
let timer = null
let lastFetch = 0
let spinTimer = null
let revealTimer = null
let wasSealed = false
let lastRevealed = ''

function rollFace() {
  return 1 + Math.floor(Math.random() * 6)
}

function stopSpin() {
  if (spinTimer) {
    window.clearInterval(spinTimer)
    spinTimer = null
  }
}

function clearReveal() {
  if (revealTimer) {
    window.clearTimeout(revealTimer)
    revealTimer = null
  }
}

function summarize(faces) {
  const sum = faces.length ? faces.reduce((total, face) => total + face, 0) : 0
  const big = sum >= 11
  const odd = sum % 2 === 1
  return {
    sum: sum || '—',
    side: sum ? (big ? 'rocket' : 'heart') : 'muted',
    sideLabel: sum ? t(big ? 'playRocket' : 'playHeart') : '—',
    parity: sum ? (odd ? 'yacht' : 'rose') : 'muted',
    parityLabel: sum ? t(odd ? 'playYacht' : 'playRose') : '—',
  }
}

function startRoll(issueNo) {
  const no = String(issueNo || '')
  if (!no) return
  if ((lastRevealed === no && phase.value === 'off') || (phase.value === 'rolling' && rollIssue.value === no) || (phase.value === 'reveal' && rollIssue.value === no)) return
  clearReveal()
  stopSpin()
  rollIssue.value = no
  result.value = null
  phase.value = 'rolling'
  dice.value = [rollFace(), rollFace(), rollFace()]
  spinTimer = window.setInterval(() => {
    dice.value = [rollFace(), rollFace(), rollFace()]
  }, 70)
}

function reveal(code, issueNo) {
  const faces = parseDice(code)
  if (faces.length < 3) return
  stopSpin()
  rollIssue.value = String(issueNo || rollIssue.value)
  dice.value = faces
  result.value = summarize(faces)
  phase.value = 'reveal'
  lastRevealed = rollIssue.value
  clearReveal()
  revealTimer = window.setTimeout(() => {
    phase.value = 'off'
    result.value = null
  }, 3200)
}

function dismissDraw() {
  if (phase.value !== 'reveal') return
  clearReveal()
  phase.value = 'off'
  result.value = null
}

function tryReveal(rows, issueNo) {
  if (phase.value !== 'rolling') return
  const no = String(issueNo || rollIssue.value)
  if (!no) return
  const hit = rows.find((item) => String(item.issue_no) === no && item.open_code)
  if (hit) reveal(hit.open_code, no)
}

const chips = computed(() => {
  const list = String(user.config?.lottery_bet_chips || '10,50,100,500')
    .split(/[,，\s]+/)
    .map((item) => Number(item))
    .filter((item) => Number.isFinite(item) && item > 0)
    .slice(0, 8)
  return list.length ? list : [10, 50, 100, 500]
})
const sidePlays = computed(() => plays.value.filter((item) => !String(item.play_code).startsWith('sum_')))
const sumPlays = computed(() => plays.value
  .filter((item) => String(item.play_code).startsWith('sum_'))
  .slice()
  .sort((a, b) => Number(String(a.play_code).replace('sum_', '')) - Number(String(b.play_code).replace('sum_', ''))))
const themes = computed(() => ['big', 'small', 'odd', 'even']
  .map((code) => sidePlays.value.find((item) => item.play_code === code))
  .filter(Boolean)
  .map((item) => {
    const theme = THEME[item.play_code] || { mark: '✦', tone: 'rocket', key: '' }
    const raw = String(pickField(locale.value, item, 'name') || '').trim()
    const fallback = theme.key ? t(theme.key) : raw
    const label = raw && !/^(大|小|单|双|単|雙|Big|Small|Odd|Even)$/i.test(raw) ? raw : fallback
    return { ...item, mark: theme.mark, tone: theme.tone, label }
  }))
const lastDice = computed(() => parseDice(history.value[0]?.open_code))
const minHint = computed(() => t('minBetHint', { n: lottery.value?.min_bet || 1 }))
const balanceText = computed(() => {
  const value = user.profile?.balance ?? user.profile?.diamond
  if (value == null || value === '') return ''
  return Number(value).toFixed(2)
})
const pastRows = computed(() => history.value.map((item) => {
  const faces = parseDice(item.open_code)
  const sum = faces.length ? faces.reduce((total, face) => total + face, 0) : 0
  const big = sum >= 11
  const odd = sum % 2 === 1
  return {
    id: item.id,
    no: shortNo(item.issue_no),
    dice: faces,
    sum: sum || '—',
    side: sum ? (big ? 'rocket' : 'heart') : 'muted',
    sideLabel: sum ? t(big ? 'playRocket' : 'playHeart') : '—',
    parity: sum ? (odd ? 'yacht' : 'rose') : 'muted',
    parityLabel: sum ? t(odd ? 'playYacht' : 'playRose') : '—',
  }
}))

function looksLikeLottery(name) {
  return /快三|彩票|くじ|サイコロ|lottery|k3|복권|xổ\s*số|หวย/i.test(name)
}

const title = computed(() => {
  if (!ready.value) return '…'
  const name = String(pickField(locale.value, lottery.value, 'name') || '').trim()
  if (name && !looksLikeLottery(name)) return name
  const seconds = Number(lottery.value?.interval_sec || 60)
  return t('rhythmName', { n: Math.max(1, Math.round(seconds / 60)) })
})

function parseDice(code) {
  const raw = String(code || '').replace(/[-\s]/g, ',')
  if (/^\d{3}$/.test(raw)) return raw.split('').map(Number)
  return raw.split(',').map((item) => Number(item)).filter((item) => item >= 1 && item <= 6)
}

function shortNo(value) {
  const text = String(value || '')
  return text.length > 6 ? text.slice(-6) : text
}

function clockText(value) {
  const seconds = Math.max(0, value)
  const minutes = Math.floor(seconds / 60)
  const rest = seconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`
}

function betStatus(status) {
  return Number(status) === 1 ? t('won') : Number(status) === 2 ? t('lost') : t('waitOpen')
}

function betLabel(item) {
  const code = String(item.bet_content || item.play_code || '')
  const theme = THEME[code]
  if (theme) return t(theme.key)
  return String(pickField(locale.value, item.play || { name: item.play_name }, 'name') || '').trim() || item.play_name || item.bet_content || code
}

async function loadIssue() {
  const prevNo = String(issue.value?.issue_no || '')
  const res = await api.lotteryIssue(Number(route.params.id))
  lottery.value = res.data?.lottery
  issue.value = res.data?.issue
  plays.value = res.data?.plays || []
  history.value = res.data?.history || []
  clock.value = res.data?.clock || clock.value
  const sealed = !!clock.value.sealed
  remain.value = Number(sealed ? clock.value.remain_open || 0 : clock.value.remain_bet || 0)
  const issueNo = String(issue.value?.issue_no || '')
  if (sealed && !wasSealed) startRoll(prevNo || issueNo)
  if (phase.value === 'rolling') {
    tryReveal(history.value, rollIssue.value)
    if (phase.value === 'rolling' && issueNo && issueNo !== rollIssue.value) {
      const found = history.value.find((item) => String(item.issue_no) === rollIssue.value && item.open_code)
        || (history.value[0]?.open_code ? history.value[0] : null)
      if (found) reveal(found.open_code, found.issue_no || rollIssue.value)
    }
  }
  wasSealed = sealed
  if (!amount.value) amount.value = String(chips.value[0] || lottery.value?.min_bet || 10)
}

async function loadBets() {
  if (!localStorage.getItem('token')) {
    bets.value = []
    return
  }
  try {
    const res = await api.myBets({ lottery_id: Number(route.params.id), limit: 8 })
    bets.value = res.data?.list || []
  } catch {
    bets.value = []
  }
}

async function submit() {
  if (betting.value) return
  if (!selected.value) return showFailToast(t('selectPlay'))
  if (clock.value.sealed) return showFailToast(t('sealed'))
  const value = Number(amount.value)
  if (!value || value <= 0) return showFailToast(t('amount'))
  betting.value = true
  try {
    await api.lotteryBet({
      lottery_id: Number(route.params.id),
      issue_id: issue.value.id,
      bet_content: selected.value,
      amount: value,
    })
    showSuccessToast(t('ok'))
    loadBets()
    user.fetchProfile()
  } finally {
    betting.value = false
  }
}

onMounted(async () => {
  try {
    await Promise.all([user.fetchProfile(), user.fetchConfig(true), loadIssue()])
    if (!amount.value) amount.value = String(chips.value[0] || 10)
    if (clock.value.sealed && issue.value?.issue_no) {
      const no = String(issue.value.issue_no)
      if (!history.value.find((item) => String(item.issue_no) === no && item.open_code)) startRoll(no)
    }
    wasSealed = !!clock.value.sealed
    await loadBets()
  } finally {
    ready.value = true
  }
  timer = window.setInterval(async () => {
    if (remain.value > 0) {
      remain.value -= 1
      if (remain.value > 0) return
      if (!clock.value.sealed) {
        clock.value.sealed = true
        startRoll(String(issue.value?.issue_no || ''))
      }
    }
    const now = Date.now()
    const gap = phase.value === 'rolling' ? 800 : 1500
    if (now - lastFetch < gap) return
    lastFetch = now
    await loadIssue()
    loadBets()
  }, 1000)
})

onUnmounted(() => {
  if (timer) window.clearInterval(timer)
  stopSpin()
  clearReveal()
})
</script>

<style scoped>
.tip-room {
  padding:0 0 20px;
  color:var(--ink)
}
.boot { margin: 10px; display: grid; gap: 12px; }
.bal {
  font-size:13px;
  font-weight:650;
  color:var(--gold)
}
.stage {
  margin:10px 10px 0;
  padding:14px 12px;
  border-radius:6px;
  background:var(--bg-elevated);
  box-shadow:0 1px 3px #0000000f
}
.stage-top {
  display:flex;
  justify-content:space-between;
  align-items:center;
  gap:10px
}
.status {
  display:inline-flex;
  align-items:center;
  gap:6px;
  padding:4px 8px;
  border-radius:4px;
  background:var(--gold-soft);
  font-size:12px;
  color:var(--gold)
}
.status i {
  width:6px;
  height:6px;
  border-radius:50%;
  background:currentColor
}
.status.sealed {
  background:var(--bg-soft);
  color:var(--muted)
}
.past-btn {
  border:1px solid var(--line);
  background:var(--bg-soft);
  color:var(--ink);
  font-size:12px;
  padding:5px 10px;
  border-radius:4px;
  display:inline-flex;
  align-items:center;
  gap:6px;
  cursor:pointer
}
.past-btn .chev {
  width:6px;
  height:6px;
  border-right:1.5px solid currentColor;
  border-bottom:1.5px solid currentColor;
  transform:rotate(45deg);
  margin-top:-2px;
  transition:transform .2s ease
}
.past-btn.open .chev {
  transform:rotate(-135deg);
  margin-top:2px
}
.clock-block {
  margin:16px 0 12px;
  text-align:center
}
.clock-label {
  margin:0 0 6px;
  font-size:12px;
  color:var(--muted)
}
.clock {
  display:block;
  font-size:40px;
  font-weight:700;
  font-variant-numeric:tabular-nums;
  letter-spacing:.04em;
  color:var(--ink);
  line-height:1
}
.clock-block.urgent .clock {
  color:var(--gold)
}
.clock-block.sealed .clock {
  color:var(--muted)
}
.stage-lead {
  margin:10px auto 0;
  max-width:18em;
  font-size:12px;
  line-height:1.5;
  color:var(--muted)
}
.stage-foot {
  display:flex;
  align-items:center;
  justify-content:center;
  gap:8px;
  font-size:12px;
  color:var(--muted)
}
.stage-foot b {
  min-width:24px;
  height:24px;
  border-radius:4px;
  background:var(--gold-soft);
  color:var(--gold);
  display:inline-grid;
  place-items:center;
  font-size:12px;
  font-weight:700
}
.past-panel {
  margin:8px 10px 0
}
.past-card {
  border-radius:6px;
  overflow:hidden;
  background:var(--bg-elevated);
  box-shadow:0 1px 3px #0000000f
}
.past-head,.past-row {
  display:grid;
  grid-template-columns:64px 1fr 1.1fr;
  gap:8px;
  align-items:center;
  padding:10px 12px
}
.past-head {
  color:var(--muted);
  font-size:11px;
  border-bottom:1px solid var(--line);
  background:var(--bg-soft)
}
.past-row+.past-row {
  border-top:1px solid var(--line)
}
.past-no {
  font-style:normal;
  font-variant-numeric:tabular-nums;
  font-size:13px;
  font-weight:600
}
.past-dice {
  display:flex;
  gap:4px
}
.past-dice b {
  width:22px;
  height:22px;
  border-radius:4px;
  background:var(--bg-soft);
  border:1px solid var(--line);
  color:var(--ink);
  display:inline-grid;
  place-items:center;
  font-size:12px;
  font-weight:700
}
.past-meta {
  display:flex;
  flex-direction:column;
  align-items:flex-end;
  gap:4px
}
.past-meta strong {
  font-size:15px;
  color:var(--gold)
}
.past-meta .tags {
  display:flex;
  gap:4px;
  flex-wrap:wrap;
  justify-content:flex-end
}
.past-meta .tags i,.draw-tags i {
  font-style:normal;
  font-size:10px;
  padding:2px 6px;
  border-radius:3px;
  background:var(--gold-soft);
  color:var(--gold)
}
.past-meta .tags i.muted {
  background:var(--bg-soft);
  color:var(--muted)
}
.past-empty {
  text-align:center;
  color:var(--muted);
  font-size:13px;
  padding:16px;
  background:var(--bg-elevated);
  border-radius:6px;
  box-shadow:0 1px 3px #0000000f
}
.sec {
  padding:12px 10px 0
}
.sec-title {
  margin:0 2px 8px;
  font-size:13px;
  font-weight:650;
  color:var(--muted)
}
.theme-grid {
  display:grid;
  grid-template-columns:1fr 1fr;
  gap:8px
}
.theme {
  border:1px solid var(--line);
  border-radius:6px;
  min-height:88px;
  padding:12px;
  color:var(--ink);
  display:flex;
  flex-direction:column;
  align-items:flex-start;
  gap:4px;
  background:var(--bg-elevated);
  cursor:pointer
}
.theme .ico {
  width:26px;
  height:26px;
  border-radius:4px;
  display:grid;
  place-items:center;
  font-size:12px;
  font-weight:700;
  background:var(--gold-soft);
  color:var(--gold)
}
.theme strong {
  font-size:16px;
  font-weight:700;
  margin-top:4px
}
.theme em {
  font-style:normal;
  font-size:12px;
  color:var(--muted)
}
.theme.on {
  border-color:var(--gold);
  background:var(--gold-soft)
}
.theme.on .ico {
  background:var(--gold);
  color:#fff
}
.sum-hint {
  margin:-2px 2px 8px;
  color:var(--muted);
  font-size:12px
}
.sum-rail {
  display:flex;
  gap:8px;
  overflow-x:auto;
  padding-bottom:2px;
  scrollbar-width:none
}
.sum-rail::-webkit-scrollbar {
  display:none
}
.sum-chip {
  flex:0 0 auto;
  min-width:52px;
  border:1px solid var(--line);
  background:var(--bg-elevated);
  border-radius:6px;
  padding:8px 10px;
  display:flex;
  flex-direction:column;
  align-items:center;
  gap:2px;
  color:var(--ink);
  cursor:pointer
}
.sum-chip strong {
  font-size:15px
}
.sum-chip em {
  font-style:normal;
  font-size:11px;
  color:var(--muted)
}
.sum-chip.on {
  border-color:var(--gold);
  background:var(--gold-soft);
  color:var(--gold)
}
.dock-space {
  height:calc(200px + var(--safe-bottom))
}
.dock {
  position:fixed;
  bottom:0;
  z-index:20;
  padding:0 10px calc(8px + var(--safe-bottom));
  pointer-events:none
}
.dock-inner {
  pointer-events:auto;
  padding:12px;
  display:flex;
  flex-direction:column;
  gap:8px;
  border-radius:6px 6px 0 0;
  background:var(--bg-elevated);
  border-top:1px solid var(--line);
  box-shadow:0 -2px 8px #0000000f;
  color:var(--ink)
}
.picked {
  font-size:12px;
  font-weight:600;
  color:var(--muted)
}
.chips {
  display:grid;
  grid-template-columns:repeat(auto-fit,minmax(56px,1fr));
  gap:6px
}
.chips button {
  border:1px solid var(--line);
  background:var(--bg-soft);
  color:var(--ink);
  border-radius:4px;
  padding:8px 0;
  font-size:13px;
  cursor:pointer
}
.chips button.on {
  border-color:var(--gold);
  color:var(--gold);
  background:var(--gold-soft)
}
.amt-row {
  display:flex;
  align-items:center;
  gap:10px;
  font-size:12px;
  color:var(--muted)
}
.amt-row input {
  flex:1;
  border:1px solid var(--line);
  background:var(--bg-soft);
  border-radius:4px;
  padding:10px 12px;
  font-size:15px;
  color:var(--ink);
  outline:none
}
.amt-row input:focus {
  border-color:var(--gold)
}
.submit {
  width:100%;
  border:0;
  border-radius:4px;
  padding:12px;
  font-size:15px;
  font-weight:700;
  color:#fff;
  background:var(--gold);
  cursor:pointer
}
.submit:disabled {
  opacity:.5;
  cursor:not-allowed
}
.bets-sec {
  padding-bottom:8px
}
.bets {
  display:flex;
  flex-direction:column;
  gap:8px
}
.bet {
  padding:12px;
  display:flex;
  justify-content:space-between;
  align-items:center;
  border-radius:6px;
  background:var(--bg-elevated);
  box-shadow:0 1px 3px #0000000f
}
.bet p {
  margin:4px 0 0;
  color:var(--muted);
  font-size:12px
}
.st {
  font-size:12px
}
.s0 {
  color:var(--gold)
}
.s1 {
  color:#2f9d6a
}
.s2 {
  color:var(--muted)
}
.empty {
  color:var(--muted);
  font-size:13px;
  padding:8px 2px
}
.draw-mask {
  position:fixed;
  left:50%;
  transform:translate(-50%);
  top:0;
  bottom:0;
  width:min(100vw,var(--app-max));
  z-index:40;
  background:var(--overlay);
  display:flex;
  align-items:center;
  justify-content:center;
  padding:24px 18px;
  box-sizing:border-box
}
.draw-sheet {
  width:100%;
  max-width:320px;
  border-radius:6px;
  overflow:hidden;
  background:var(--bg-elevated);
  box-shadow:0 8px 24px #0000002e
}
.draw-body {
  padding:22px 18px 18px;
  text-align:center;
  color:var(--ink)
}
.draw-label {
  margin:0;
  font-size:16px;
  font-weight:700;
  color:var(--ink)
}
.draw-no {
  margin:6px 0 0;
  font-size:12px;
  color:var(--muted);
  font-variant-numeric:tabular-nums
}
.draw-dice {
  margin:18px 0 8px;
  display:flex;
  justify-content:center;
  gap:10px
}
.draw-dice .die {
  width:48px;
  height:48px;
  border-radius:6px;
  display:grid;
  place-items:center;
  font-size:22px;
  font-weight:700;
  color:var(--gold);
  background:var(--bg-soft);
  border:1px solid var(--line)
}
.draw-dice.spin .die {
  animation:dieShake-f2f0264f .18s linear infinite
}
.draw-dice.spin .die:nth-child(2) {
  animation-delay:.05s
}
.draw-dice.spin .die:nth-child(3) {
  animation-delay:.1s
}
.draw-sum {
  margin-top:6px;
  font-size:36px;
  font-weight:700;
  color:var(--gold)
}
.draw-tags {
  margin-top:10px;
  display:flex;
  justify-content:center;
  gap:8px;
  flex-wrap:wrap
}
.draw-hint {
  margin:14px 0 0;
  font-size:12px;
  color:var(--muted)
}
@keyframes dieShake-f2f0264f {
  0% {
    transform:translateY(0)
  }
  25% {
    transform:translateY(-4px)
  }
  50% {
    transform:translateY(2px)
  }
  75% {
    transform:translateY(-2px)
  }
  to {
    transform:translateY(0)
  }
}
@media (prefers-reduced-motion: reduce) {
  .draw-dice.spin .die {
    animation:none
  }
}

</style>
