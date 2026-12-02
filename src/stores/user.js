import { defineStore } from 'pinia'
import { api, memoClear } from '@/api'

export const useUserStore = defineStore('user', {
  state: () => ({
    token: localStorage.getItem('token') || '',
    profile: null,
    config: {},
  }),
  getters: {
    isLogin: (state) => !!state.token && state.profile?.id !== 0,
  },
  actions: {
    async fetchProfile() {
      if (!this.token) return
      const res = await api.profile()
      this.profile = res.data
    },
    async fetchConfig(force = false) {
      if (!force && this.config && Object.keys(this.config).length > 0) return
      if (force) memoClear('cfg')
      if (!force && typeof window !== 'undefined' && window.__XY_CFG_PROMISE__) {
        try {
          const cached = await window.__XY_CFG_PROMISE__
          delete window.__XY_CFG_PROMISE__
          if (cached && cached.code === 0) {
            this.config = cached.data || {}
            return
          }
        } catch {
          delete window.__XY_CFG_PROMISE__
        }
      }
      const res = await api.config()
      this.config = res.data || {}
    },
    setToken(token) {
      this.token = token
      localStorage.setItem('token', token)
    },
    logout() {
      this.token = ''
      this.profile = null
      localStorage.removeItem('token')
    },
  },
})
