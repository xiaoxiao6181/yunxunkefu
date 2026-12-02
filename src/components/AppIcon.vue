<template>
  <svg class="app-icon" :class="{ on: active }" xmlns="http://www.w3.org/2000/svg" :width="px" :height="px" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <g v-if="name === 'home'">
      <path d="M4.5 10.2 12 4.2l7.5 6V19a1.3 1.3 0 0 1-1.3 1.3h-4.1v-5.2h-4.2v5.2H5.8A1.3 1.3 0 0 1 4.5 19v-8.8Z" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" fill="none" />
      <path d="M12 13.2c.9-1 2.5-.3 2.5 1.1 0 1.4-2.5 2.9-2.5 2.9s-2.5-1.5-2.5-2.9c0-1.4 1.6-2.1 2.5-1.1Z" :fill="active ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" />
    </g>
    <g v-else-if="name === 'companions'">
      <path d="M12 19.8S5.2 15.6 5.2 10.4A3.8 3.8 0 0 1 12 8a3.8 3.8 0 0 1 6.8 2.4c0 5.2-6.8 9.4-6.8 9.4Z" :fill="active ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" />
    </g>
    <g v-else-if="name === 'videos'">
      <rect x="3.5" y="5.5" width="13.5" height="13" rx="2.2" stroke="currentColor" stroke-width="1.75" fill="none" />
      <path d="M17 9.2 20.5 7v10L17 14.8" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" fill="none" />
      <path d="M9.2 9.6v4.8l4.2-2.4-4.2-2.4Z" :fill="active ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" />
    </g>
    <g v-else-if="name === 'discover'">
      <path d="M12 3.8 13.4 8.2 18 9.2l-3.4 3.2.9 4.6L12 14.8 8.5 17l.9-4.6L6 9.2l4.6-1L12 3.8Z" :fill="active ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" />
      <circle cx="18.2" cy="5.2" r="1.2" fill="currentColor" opacity="0.55" />
    </g>
    <g v-else-if="name === 'mine'">
      <circle cx="12" cy="8.2" r="3.2" stroke="currentColor" stroke-width="1.75" fill="none" />
      <path d="M5.2 19.2c.8-3.2 3.2-4.8 6.8-4.8s6 1.6 6.8 4.8" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" fill="none" />
    </g>
    <g v-else-if="name === 'service'">
      <path d="M5 6.5A3 3 0 0 1 8 4h8a3 3 0 0 1 3 2.5v6A3 3 0 0 1 16 16h-3.2L9 19.2V16H8a3 3 0 0 1-3-3.5v-6Z" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" fill="none" />
      <path d="M12 9.2c.55-.6 1.55-.2 1.55.7 0 .85-1.55 1.75-1.55 1.75S10.45 10.75 10.45 9.9c0-.9 1-.1.55-.7Z" :fill="active ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" />
    </g>
    <g v-else-if="name === 'wallet'">
      <path d="M12 3.8 17.5 9.2 12 20.2 6.5 9.2 12 3.8Z" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" fill="none" />
      <path d="M6.5 9.2h11" stroke="currentColor" stroke-width="1.5" fill="none" />
      <path d="M12 3.8v5.4" stroke="currentColor" stroke-width="1.5" fill="none" />
    </g>
    <g v-else-if="name === 'recharge'">
      <path d="M12 3.8 17.2 9 12 19.5 6.8 9 12 3.8Z" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" fill="none" />
      <path d="M12 10.2v4.2M10 12.3h4" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" fill="none" />
    </g>
    <g v-else-if="name === 'withdraw'">
      <rect x="4" y="6" width="16" height="12" rx="2.2" stroke="currentColor" stroke-width="1.75" fill="none" />
      <path d="M4 10h16" stroke="currentColor" stroke-width="1.5" fill="none" />
      <path d="M12 12.2v4.2M10.2 14.8 12 16.6l1.8-1.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none" />
    </g>
    <g v-else-if="name === 'banks'">
      <rect x="3.5" y="6" width="17" height="12" rx="2" stroke="currentColor" stroke-width="1.75" fill="none" />
      <path d="M3.5 10h17" stroke="currentColor" stroke-width="1.6" fill="none" />
      <path d="M7 14.5h4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none" />
      <circle cx="16.2" cy="14.5" r="1.1" fill="currentColor" opacity="0.55" />
    </g>
    <g v-else-if="name === 'ledgers'">
      <path d="M7 4.5h9.5A2 2 0 0 1 18.5 6.5v13a2 2 0 0 1-2 2H7A2.5 2.5 0 0 1 4.5 19V7A2.5 2.5 0 0 1 7 4.5Z" stroke="currentColor" stroke-width="1.75" fill="none" />
      <path d="M8.5 9h7M8.5 12.5h7M8.5 16h4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none" />
    </g>
    <g v-else-if="name === 'orders'">
      <rect x="5" y="4.5" width="14" height="15.5" rx="2" stroke="currentColor" stroke-width="1.75" fill="none" />
      <path d="M9 4.5V3.8a1.2 1.2 0 0 1 1.2-1.2h3.6A1.2 1.2 0 0 1 15 3.8v.7" stroke="currentColor" stroke-width="1.5" fill="none" />
      <path d="M8.5 11.2h7M8.5 14.5h5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none" />
    </g>
    <g v-else-if="name === 'settings'">
      <circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="1.75" fill="none" />
      <path d="M12 3.6v2.1M12 18.3v2.1M3.6 12h2.1M18.3 12h2.1M6.1 6.1l1.5 1.5M16.4 16.4l1.5 1.5M17.9 6.1l-1.5 1.5M7.6 16.4l-1.5 1.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none" />
    </g>
    <g v-else-if="name === 'security'">
      <path d="M12 3.5 18.5 6v5.2c0 4.2-2.8 7.4-6.5 8.8-3.7-1.4-6.5-4.6-6.5-8.8V6L12 3.5Z" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" fill="none" />
      <path d="m9.2 12 1.9 1.9 3.7-3.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none" />
    </g>
    <g v-else-if="name === 'notice'">
      <path d="M12 4.2a4.8 4.8 0 0 1 4.8 4.8v2.2c0 1.5.6 2.5 1.4 3.4H5.8c.8-.9 1.4-1.9 1.4-3.4V9A4.8 4.8 0 0 1 12 4.2Z" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" fill="none" />
      <path d="M10 18.2a2 2 0 0 0 4 0" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none" />
      <path d="M12 3.2v1" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none" />
    </g>
    <g v-else-if="name === 'volume'">
      <path d="M4.5 9.5h3.2L12 6.2v11.6L7.7 14.5H4.5V9.5Z" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" fill="none" />
      <path d="M15 9.2a3.2 3.2 0 0 1 0 5.6M17.4 7.2a5.6 5.6 0 0 1 0 9.6" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" fill="none" />
    </g>
    <g v-else-if="name === 'sun'">
      <circle cx="12" cy="12" r="3.6" stroke="currentColor" stroke-width="1.9" fill="none" />
      <line x1="12" y1="2.8" x2="12" y2="5.2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" />
      <line x1="12" y1="18.8" x2="12" y2="21.2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" />
      <line x1="2.8" y1="12" x2="5.2" y2="12" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" />
      <line x1="18.8" y1="12" x2="21.2" y2="12" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" />
      <line x1="5.5" y1="5.5" x2="7.2" y2="7.2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" />
      <line x1="16.8" y1="16.8" x2="18.5" y2="18.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" />
      <line x1="18.5" y1="5.5" x2="16.8" y2="7.2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" />
      <line x1="7.2" y1="16.8" x2="5.5" y2="18.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" />
    </g>
    <g v-else-if="name === 'moon'">
      <path d="M14.2 3.8A8.2 8.2 0 1 0 20.2 14.5 6.6 6.6 0 0 1 14.2 3.8Z" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" fill="none" />
    </g>
    <g v-else-if="name === 'language'">
      <circle cx="12" cy="12" r="8.2" stroke="currentColor" stroke-width="1.9" fill="none" />
      <ellipse cx="12" cy="12" rx="3.4" ry="8.2" stroke="currentColor" stroke-width="1.55" fill="none" />
      <line x1="3.8" y1="12" x2="20.2" y2="12" stroke="currentColor" stroke-width="1.55" />
      <path d="M5.2 7.5h13.6M5.2 16.5h13.6" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" fill="none" />
    </g>
    <g v-else-if="name === 'camera'">
      <path d="M8 7.2 9.2 5.5h5.6L16 7.2h2.2A2 2 0 0 1 20.2 9.2v8A2 2 0 0 1 18.2 19.2H5.8A2 2 0 0 1 3.8 17.2v-8A2 2 0 0 1 5.8 7.2H8Z" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" fill="none" />
      <circle cx="12" cy="13" r="3" stroke="currentColor" stroke-width="1.6" fill="none" />
    </g>
    <g v-else-if="name === 'records'">
      <circle cx="12" cy="12" r="8" stroke="currentColor" stroke-width="1.75" fill="none" />
      <path d="M12 7.5V12l3 2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none" />
    </g>
    <g v-else-if="name === 'logout'">
      <path d="M10 4.8H7.2A2.2 2.2 0 0 0 5 7v10a2.2 2.2 0 0 0 2.2 2.2H10" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" fill="none" />
      <path d="M14 8.2 17.8 12 14 15.8M8.5 12H17.5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" fill="none" />
    </g>
    <g v-else-if="name === 'profile'">
      <circle cx="12" cy="8" r="3.1" stroke="currentColor" stroke-width="1.75" fill="none" />
      <path d="M5.5 19c.7-3 3-4.6 6.5-4.6s5.8 1.6 6.5 4.6" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" fill="none" />
      <path d="M15.8 7.2h2.4M17 6v2.4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none" />
    </g>
    <g v-else>
      <circle cx="12" cy="12" r="7" stroke="currentColor" stroke-width="1.75" fill="none" />
    </g>
  </svg>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  name: { type: String, default: '' },
  size: { type: [Number, String], default: 22 },
  active: { type: Boolean, default: false },
})

const px = computed(() => Number(props.size) || 22)
</script>

<style scoped>
.app-icon { display: block; flex: 0 0 auto; color: inherit; overflow: visible; pointer-events: none; }
.app-icon.on { transform: translateY(-.5px); }
</style>
