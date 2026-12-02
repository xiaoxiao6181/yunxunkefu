<template>
  <span class="brand-mark" :class="[`sz-${size}`, { ring }]" aria-hidden="true">
    <svg viewBox="0 0 64 64" fill="none">
      <defs>
        <linearGradient id="bmDeep" x1="12" y1="8" x2="52" y2="56" gradientUnits="userSpaceOnUse">
          <stop stop-color="#E8D4A8" />
          <stop offset="0.5" stop-color="#C9A86A" />
          <stop offset="1" stop-color="#A8874A" />
        </linearGradient>
        <linearGradient id="bmRose" x1="20" y1="18" x2="48" y2="46" gradientUnits="userSpaceOnUse">
          <stop stop-color="#F0E0C4" />
          <stop offset="1" stop-color="#D4B87A" />
        </linearGradient>
      </defs>
      <path d="M18.5 40.5c0-10.8 8.2-18.2 18.8-18.2 3.4 0 6.5.8 9.1 2.2" stroke="url(#bmDeep)" stroke-width="3.2" stroke-linecap="round" />
      <path d="M45.5 23.5c0 10.8-8.2 18.2-18.8 18.2-3.4 0-6.5-.8-9.1-2.2" stroke="url(#bmRose)" stroke-width="3.2" stroke-linecap="round" opacity="0.92" />
      <path d="M22 22.8c6.6-6.2 15.8-6.4 21.6-.8" stroke="url(#bmDeep)" stroke-width="2.4" stroke-linecap="round" opacity="0.85" />
      <path d="M42 41.2c-6.6 6.2-15.8 6.4-21.6.8" stroke="url(#bmRose)" stroke-width="2.4" stroke-linecap="round" opacity="0.75" />
      <circle cx="32" cy="32" r="3.2" fill="url(#bmDeep)" />
      <circle class="bm-core" cx="32" cy="32" r="1.35" opacity="0.55" />
    </svg>
  </span>
</template>

<script setup>
defineProps({
  size: { type: String, default: 'md' },
  ring: { type: Boolean, default: true },
})
</script>

<style scoped>
.brand-mark { display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto; border-radius: 6px; background: var(--gold-soft); overflow: hidden; }
.brand-mark.ring { border: 1px solid var(--line); }
.brand-mark svg { width: 72%; height: 72%; display: block; }
.bm-core { fill: var(--bg-elevated); }
.sz-sm { width: 32px; height: 32px; }
.sz-md { width: 42px; height: 42px; }
.sz-lg { width: 52px; height: 52px; }
</style>
