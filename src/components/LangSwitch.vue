<template>
  <div class="lang-switch" :class="variant">
    <button v-if="variant !== 'hidden'" type="button" class="trigger" :aria-label="t('language')" @click="open">
      <AppIcon name="language" :size="18" />
      <span class="code">{{ short }}</span>
      <span v-if="variant === 'row'" class="row-name">{{ t('language') }}</span>
      <em v-if="variant === 'row'" class="row-cur">{{ native }}</em>
    </button>
    <van-popup
      v-model:show="visible"
      position="bottom"
      round
      teleport="body"
      safe-area-inset-bottom
      :z-index="3000"
      :overlay-style="{ background: 'var(--overlay)' }"
    >
      <div class="lang-sheet">
        <div class="handle" aria-hidden="true"></div>
        <h3 class="title">{{ t('language') }}</h3>
        <ul class="list">
          <li v-for="item in LANGS" :key="item.code">
            <button type="button" class="lang-row" :class="{ on: item.code === locale }" @click="choose(item.code)">
              <span class="name">{{ item.native }}</span>
              <span class="tag">{{ shortOf(item.code) }}</span>
              <span v-if="item.code === locale" class="tick" aria-hidden="true">✓</span>
            </button>
          </li>
        </ul>
        <button type="button" class="close" @click="visible = false">{{ t('cancel') }}</button>
      </div>
    </van-popup>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { api } from '@/api'
import { LANGS, setLang } from '@/i18n'
import { useUserStore } from '@/stores/user'
import AppIcon from '@/components/AppIcon.vue'

const props = defineProps({
  variant: { type: String, default: 'fab' },
  persist: { type: Boolean, default: false },
})

const { t, locale } = useI18n()
const user = useUserStore()
const visible = ref(false)

function shortOf(code) {
  if (code === 'zh-TW') return t('langShortTw')
  if (code === 'zh') return t('langShortZh')
  if (code === 'ja') return t('langShortJa')
  if (code === 'ko') return t('langShortKo')
  if (code === 'vi') return t('langShortVi')
  if (code === 'th') return t('langShortTh')
  if (code === 'en') return t('langShortEn')
  return String(code).slice(0, 2).toUpperCase()
}

const short = computed(() => shortOf(String(locale.value || '')))
const native = computed(() => LANGS.find((item) => item.code === locale.value)?.native || short.value)

function open() {
  visible.value = true
}

function choose(code) {
  if (!code) return
  setLang(code)
  visible.value = false
  if (props.persist && user.token) api.updateProfile({ lang: code }).catch(() => {})
}

defineExpose({ open })
</script>

<style scoped>
.trigger { display: inline-flex; align-items: center; gap: 5px; border: 0; cursor: pointer; font-family: inherit; color: inherit; background: transparent; }
.trigger :deep(.app-icon) { flex: 0 0 auto; }
.code { font-size: 11px; font-weight: 600; letter-spacing: .06em; line-height: 1; }
.fab { position: absolute; top: calc(12px + env(safe-area-inset-top, 0px)); right: 14px; z-index: 5; }
.fab .trigger { min-width: 44px; height: 36px; padding: 0 10px; border-radius: 6px; color: var(--ink); background: var(--bg-elevated); border: 1px solid var(--line); box-shadow: 0 1px 3px #0000000f; }
.fab .trigger:active { opacity: .9; }
.chip .trigger { min-height: 32px; padding: 0 10px; border-radius: 6px; color: var(--gold); background: var(--gold-soft); border: 1px solid var(--line); }
.row .code { display: none; }
.row .trigger { width: 100%; justify-content: flex-start; gap: 12px; padding: 0; color: inherit; }
.row .trigger :deep(.app-icon) { width: 32px; height: 32px; padding: 7px; box-sizing: border-box; border-radius: 6px; background: var(--gold-soft); color: var(--gold); }
.row-name { flex: 1; text-align: left; font-size: 14px; font-weight: 500; }
.row-cur { font-style: normal; font-size: 12px; color: var(--gold); }
</style>

<style>
.lang-sheet { padding: 8px 16px calc(14px + env(safe-area-inset-bottom, 0px)); background: var(--bg-elevated); color: var(--ink); }
.lang-sheet .handle { width: 36px; height: 4px; margin: 4px auto 12px; border-radius: 999px; background: var(--line); }
.lang-sheet .title { margin: 0 2px 10px; font-size: 16px; font-weight: 650; color: var(--ink); }
.lang-sheet .list { list-style: none; margin: 0; padding: 0; display: grid; gap: 0; max-height: min(56vh, 420px); overflow-y: auto; -webkit-overflow-scrolling: touch; }
.lang-sheet .lang-row { width: 100%; display: flex; align-items: center; gap: 10px; min-height: 48px; padding: 0 12px; border: 0; border-radius: 0; border-bottom: 1px solid var(--line); background: transparent; color: var(--ink); cursor: pointer; font-family: inherit; text-align: left; }
.lang-sheet .list li:last-child .lang-row { border-bottom: 0; }
.lang-sheet .lang-row:active { background: var(--bg-soft); }
.lang-sheet .lang-row.on { background: var(--gold-soft); }
.lang-sheet .lang-row .name { flex: 1; font-size: 15px; font-weight: 500; }
.lang-sheet .lang-row .tag { font-size: 11px; font-weight: 600; color: var(--muted); min-width: 28px; text-align: right; }
.lang-sheet .lang-row.on .tag { color: var(--gold); }
.lang-sheet .lang-row .tick { color: var(--gold); font-size: 14px; font-weight: 700; }
.lang-sheet .close { width: 100%; margin-top: 10px; min-height: 44px; border: 1px solid var(--line); border-radius: 6px; background: transparent; color: var(--muted); font-size: 14px; cursor: pointer; }
</style>
