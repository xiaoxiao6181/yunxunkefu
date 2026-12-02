import { computed, ref } from 'vue'

const KEY = 'xy_theme'
export const theme = ref('light')

export function readTheme() {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'dark' || saved === 'light') return saved
  } catch {
    /* private mode */
  }
  return 'light'
}

export function applyTheme(value) {
  const next = value || readTheme()
  theme.value = next
  if (typeof document !== 'undefined') document.documentElement.setAttribute('data-theme', next)
  try {
    localStorage.setItem(KEY, next)
  } catch {
    /* ignore */
  }
  return next
}

export function useTheme() {
  const isDark = computed(() => theme.value === 'dark')
  function setTheme(value) {
    applyTheme(value)
  }
  function toggle() {
    applyTheme(theme.value === 'dark' ? 'light' : 'dark')
  }
  return { theme, isDark, setTheme, toggle, applyTheme }
}
