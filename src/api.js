import axios from 'axios'
import { showToast } from 'vant'

export function readConfig() {
  return window.__XY_CONFIG__ || {}
}

export function apiBase() {
  return ((readConfig().apiBase || '').trim() || '/api/v1').replace(/\/$/, '')
}

export function assetOrigin() {
  const configured = (readConfig().assetBase || '').trim().replace(/\/$/, '')
  if (configured) return configured
  const base = apiBase()
  if (/^https?:\/\//i.test(base)) {
    try {
      return new URL(base).origin
    } catch {
      return ''
    }
  }
  return ''
}

export function media(url) {
  if (!url) return ''
  if (/^(https?:)?\/\//i.test(url) || url.startsWith('data:') || url.startsWith('blob:')) return url
  const origin = assetOrigin()
  const path = url.startsWith('/') ? url : `/${url}`
  return origin ? `${origin}${path}` : path
}

const NET = {
  networkError: {
    ja: '通信エラー',
    zh: '网络异常',
    'zh-tw': '網路異常',
    ko: '네트워크 오류',
    en: 'Network error',
    vi: 'Lỗi mạng',
    th: 'เครือข่ายผิดพลาด',
  },
  timeout: {
    ja: 'タイムアウト',
    zh: '请求超时',
    'zh-tw': '請求逾時',
    ko: '시간 초과',
    en: 'Request timeout',
    vi: 'Hết thời gian',
    th: 'หมดเวลา',
  },
}

function netMsg(key) {
  const lang = String(localStorage.getItem('lang') || 'ja').toLowerCase().replace('_', '-')
  const table = NET[key]
  const short = lang.split('-')[0]
  return table[lang] || table[short] || table.ja || table.zh
}

const http = axios.create({ baseURL: apiBase(), timeout: 20000 })

http.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  const lang = localStorage.getItem('lang') || 'ja'
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
    config.headers.token = token
  }
  config.headers['X-Lang'] = lang
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    if (config.headers && typeof config.headers.set === 'function') config.headers.delete('Content-Type')
    else if (config.headers) {
      delete config.headers['Content-Type']
      delete config.headers['content-type']
    }
  }
  if (String(config.method || 'get').toLowerCase() === 'get') {
    config.params = { ...(config.params || {}), lang }
  }
  return config
})

http.interceptors.response.use(
  (res) => {
    const body = res.data
    const silent = !!res.config?.silent
    if (body && typeof body.code !== 'undefined' && body.code !== 0) {
      if (body.code === 401) {
        localStorage.removeItem('token')
        import('./stores/user').then(({ useUserStore }) => {
          try {
            useUserStore().$patch({ token: '', profile: null })
          } catch {
            /* pinia may not be active yet */
          }
        })
        const hash = location.hash || ''
        if (!/#\/(login|register)/.test(hash)) location.hash = '#/login'
      }
      if (!silent) showToast(body.msg || netMsg('networkError'))
      return Promise.reject(body)
    }
    return body
  },
  (err) => {
    if (!err?.config?.silent) {
      const message = String(err?.message || '')
      showToast(/timeout/i.test(message) ? netMsg('timeout') : netMsg('networkError'))
    }
    return Promise.reject(err)
  },
)

const memo = new Map()
const MEMO_TTL = 60000

export function memoGet(key, loader, ttl = MEMO_TTL) {
  const now = Date.now()
  const hit = memo.get(key)
  if (hit && now - hit.at < ttl) return hit.p
  const pending = loader().catch((err) => {
    memo.delete(key)
    throw err
  })
  memo.set(key, { at: now, p: pending })
  return pending
}

export function memoClear(prefix) {
  if (!prefix) {
    memo.clear()
    return
  }
  for (const key of [...memo.keys()]) {
    if (key === prefix || key.startsWith(prefix)) memo.delete(key)
  }
}

export const api = {
  login: (data) => http.post('/auth/login', data),
  register: (data) => http.post('/auth/register', data),
  guest: () => http.post('/auth/guest'),
  profile: () => http.get('/auth/profile'),
  updateProfile: (data) => http.post('/auth/profile', data),
  uploadImage: (file) => {
    const body = new FormData()
    body.append('file', file)
    return http.post('/upload/image', body)
  },
  changePassword: (data) => http.post('/auth/password', data),
  setPayPassword: (data) => http.post('/auth/pay-password', data),
  config: () => memoGet('cfg', () => http.get('/system/config')),
  banners: () => memoGet('banners', () => http.get('/system/banners')),
  notices: () => http.get('/system/notices'),
  marquees: () => memoGet('marquees', () => http.get('/system/marquees')),
  popups: () => memoGet('popups', () => http.get('/system/popups'), 30000),
  regions: () => memoGet('regions', () => http.get('/companions/regions'), 180000),
  companionCategories: () => memoGet('companionCats', () => http.get('/companions/categories'), 180000),
  companionTags: () => memoGet('companionTags', () => http.get('/companions/tags'), 180000),
  companions: (params) => http.get('/companions', { params }),
  companionDetail: (id) => http.get(`/companions/${id}`),
  book: (data) => http.post('/companions/order', data),
  tip: (data) => http.post('/companions/tip', data),
  myOrders: () => http.get('/companions/orders/mine'),
  wallet: () => http.get('/wallet/overview'),
  recharge: (data) => http.post('/wallet/recharge', data),
  rechargeCancel: (data) => http.post('/wallet/recharge/cancel', data),
  depositAccounts: (params) => http.get('/wallet/deposit-accounts', { params }),
  withdraw: (data) => http.post('/wallet/withdraw', data),
  ledgers: (params) => http.get('/wallet/ledgers', { params }),
  banks: () => http.get('/wallet/banks'),
  bankSave: (data) => http.post('/wallet/banks', data),
  bankDelete: (data) => http.post('/wallet/banks/delete', data),
  bankDict: () => http.get('/wallet/bank-dict'),
  openVip: () => http.post('/wallet/vip'),
  recharges: () => http.get('/wallet/recharges'),
  withdraws: (params) => http.get('/wallet/withdraws', { params }),
  videoCategories: () => memoGet('videoCats', () => http.get('/videos/categories'), 180000),
  videos: (params) => http.get('/videos', { params }),
  videoDetail: (id) => http.get(`/videos/${id}`),
  videoPurchase: (data) => http.post('/videos/purchase', data),
  videoWatch: (data) => http.post('/videos/watch', data, { silent: true, timeout: 8000 }),
  lotteryHot: () => http.get('/lottery/hot'),
  lotteryList: () => http.get('/lottery/list'),
  lotteryIssue: (lotteryId) => http.get('/lottery/issue', { params: { lottery_id: lotteryId } }),
  lotteryBet: (data) => http.post('/lottery/bet', data),
  myBets: (params) => http.get('/lottery/bets/mine', { params }),
}
