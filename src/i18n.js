import { createI18n } from 'vue-i18n'
import { Locale } from 'vant'
import zhCN from 'vant/es/locale/lang/zh-CN'
import zhTWLocale from 'vant/es/locale/lang/zh-TW'
import jaJP from 'vant/es/locale/lang/ja-JP'
import enUS from 'vant/es/locale/lang/en-US'
import koKR from 'vant/es/locale/lang/ko-KR'
import viVN from 'vant/es/locale/lang/vi-VN'
import thTH from 'vant/es/locale/lang/th-TH'
import langs from './i18n/langs.json'
import zh from './i18n/zh.json'
import zhTW from './i18n/zh-TW.json'
import ja from './i18n/ja.json'
import ko from './i18n/ko.json'
import en from './i18n/en.json'
import vi from './i18n/vi.json'
import th from './i18n/th.json'

export const LANGS = langs

export function normalizeLang(input) {
  const raw = String(input || '').trim()
  const lower = raw.toLowerCase()
  if (lower === 'zh-tw' || lower === 'zh-hant' || lower === 'tw') return 'zh-TW'
  if (lower === 'zh-cn' || lower === 'zh-hans') return 'zh'
  if (['ja', 'ko', 'en', 'vi', 'th', 'zh'].includes(raw)) return raw
  return 'ja'
}

export function preferText(locale, zhText, jaText) {
  const lang = normalizeLang(locale)
  if (lang === 'ja') return String(jaText || zhText || '')
  if (lang === 'zh' || lang === 'zh-TW') return String(zhText || jaText || '')
  return String(jaText || zhText || '')
}

const suffix = { zh: '', 'zh-TW': '_tw', ja: '_ja', vi: '_vi', ko: '_ko', en: '_en', th: '_th' }

export function pickField(locale, row, field) {
  if (!row) return ''
  const lang = normalizeLang(locale)
  const keys = []
  if (lang === 'ja') keys.push(field + '_ja', field)
  else if (lang === 'zh') keys.push(field, field + '_ja')
  else if (lang === 'zh-TW') keys.push(field + '_tw', field, field + '_ja')
  else {
    const extra = suffix[lang] ?? ''
    if (extra) keys.push(field + extra)
    keys.push(field + '_ja', field, field + '_en')
  }
  const seen = new Set()
  for (const key of keys) {
    if (seen.has(key)) continue
    seen.add(key)
    const value = row[key]
    if (value != null && String(value).trim() !== '') return String(value)
  }
  return ''
}

const regionLang = {
  日本: 'ja',
  japan: 'ja',
  韩国: 'ko',
  韓國: 'ko',
  korea: 'ko',
  越南: 'vi',
  vietnam: 'vi',
  澳门: 'zh-TW',
  澳門: 'zh-TW',
  macau: 'zh-TW',
  macao: 'zh-TW',
  香港: 'zh-TW',
  'hong kong': 'zh-TW',
  hongkong: 'zh-TW',
  台湾: 'zh-TW',
  台灣: 'zh-TW',
  taiwan: 'zh-TW',
  泰国: 'th',
  泰國: 'th',
  thailand: 'th',
}

function regionOf(row, region) {
  const names = [region?.name, region?.name_ja, region?.name_en, row?.region_name, row?.service_city]
    .map((item) => String(item || '').trim())
    .filter(Boolean)
  for (const name of names) {
    const hit = regionLang[name] || regionLang[name.toLowerCase()]
    if (hit) return hit
  }
  const jaName = String(row?.name_ja || row?.name || '')
  const koName = String(row?.name_ko || '')
  const viName = String(row?.name_vi || '')
  if (/[\u3040-\u30FF]/.test(jaName)) return 'ja'
  if (/[가-힣]/.test(koName) || /[가-힣]/.test(String(row?.name || ''))) return 'ko'
  if (/[ăâêôơưđàáảãạ]/i.test(viName) || /[ăâêôơưđ]/i.test(String(row?.name || ''))) return 'vi'
  return ''
}

export function pickName(locale, row, field, region) {
  if (!row) return ''
  if (field === 'name') {
    const lang = regionOf(row, region)
    if (lang) {
      const extra = suffix[lang] ?? ''
      const keys = extra ? [field + extra, field] : [field]
      for (const key of keys) {
        const value = row[key]
        if (value != null && String(value).trim() !== '') return String(value)
      }
    }
  }
  return pickField(locale, row, field)
}

export function siteName(locale, cfg, key = 'site_name') {
  const row = cfg || {}
  const lang = normalizeLang(locale)
  const order = {
    ja: [key, key + '_ja', key + '_zh'],
    zh: [key + '_zh', key + '_ja', key],
    'zh-TW': [key + '_tw', key + '_zh', key + '_ja', key],
    vi: [key + '_vi', key + '_ja', key + '_zh', key],
    ko: [key + '_ko', key + '_ja', key + '_zh', key],
    en: [key + '_en', key + '_ja', key + '_zh', key],
    th: [key + '_th', key + '_ja', key + '_zh', key],
  }
  for (const name of order[lang] || [key]) {
    if (row[name]) return String(row[name])
  }
  return String(row[key] || '')
}

export function measurements(row) {
  if (!row) return ''
  if (row.measurements) return String(row.measurements)
  const chest = Number(row.chest || 0)
  const waist = Number(row.waist || 0)
  const hip = Number(row.hip || 0)
  return chest >= 70 && waist >= 45 && hip >= 70 ? `${chest}/${waist}/${hip}` : ''
}

export function bodyLine(row) {
  if (!row) return ''
  const height = Number(row.height || 0)
  const size = measurements(row)
  const bust = String(row.bust || '').trim()
  const parts = []
  if (height > 0) parts.push(height + 'cm')
  if (size) parts.push(size)
  else if (bust) parts.push(bust)
  return parts.join(' · ')
}

export function moneyText(row, kind = 'price') {
  if (!row) return ''
  const text = kind === 'amount' ? row.amount_text : row.price_text
  if (text) return String(text)
  const amount = Number(row[kind === 'amount' ? 'display_amount' : 'display_price'] ?? row[kind] ?? 0)
  if (amount <= 0) return ''
  return String(row.currency_symbol || '¥') + Number(amount).toLocaleString()
}

export const i18n = createI18n({
  legacy: false,
  locale: normalizeLang(localStorage.getItem('lang') || 'ja'),
  fallbackLocale: 'zh',
  messages: { zh, 'zh-TW': zhTW, ja, ko, en, vi, th },
})

const vantPack = {
  zh: zhCN,
  'zh-TW': zhTWLocale,
  ja: jaJP,
  en: enUS,
  ko: koKR,
  vi: viVN,
  th: thTH,
}

const vantName = {
  zh: 'zh-CN',
  'zh-TW': 'zh-TW',
  ja: 'ja-JP',
  en: 'en-US',
  ko: 'ko-KR',
  vi: 'vi-VN',
  th: 'th-TH',
}

export function applyVantLocale(lang) {
  const code = normalizeLang(lang)
  Locale.use(vantName[code] || 'zh-CN', vantPack[code] || zhCN)
}

export function setLang(lang) {
  const code = normalizeLang(lang)
  i18n.global.locale.value = code
  localStorage.setItem('lang', code)
  document.documentElement.lang = code
  applyVantLocale(code)
}
