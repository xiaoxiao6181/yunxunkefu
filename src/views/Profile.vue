<template>
  <div class="p acc-page">
    <van-nav-bar :title="t('editProfile')" left-arrow @click-left="$router.back()" />
    <div v-if="!ready" class="acc-panel first boot" aria-busy="true">
      <i class="xy-skel face"></i>
      <i class="xy-skel line title"></i>
      <i class="xy-skel line"></i>
    </div>
    <div v-else class="acc-panel first">
      <button
        type="button"
        class="avatar-pick"
        :class="{ busy }"
        :disabled="busy"
        :aria-label="t('changeAvatar')"
        @click="pick"
      >
        <span class="face">
          <img v-if="preview || avatar" :src="preview || avatar" alt="" />
          <span v-else class="letter">{{ (nickname || 'U').slice(0, 1) }}</span>
        </span>
        <span class="cam"><AppIcon name="camera" :size="16" /></span>
      </button>
      <p class="tip">{{ t('changeAvatarHint') }}</p>
      <input ref="fileRef" class="file" type="file" accept="image/*" @change="onFile" />
      <van-field v-model="nickname" :label="t('nickname')" :placeholder="t('nickname')" maxlength="24" />
      <van-button block round color="#C9A86A" class="btn" :loading="busy" @click="save">{{ t('saveProfile') }}</van-button>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { closeToast, showLoadingToast, showSuccessToast, showToast } from 'vant'
import { api, media } from '@/api'
import { useUserStore } from '@/stores/user'
import AppIcon from '@/components/AppIcon.vue'

const { t, locale } = useI18n()
const user = useUserStore()
const fileRef = ref(null)
const nickname = ref(user.profile?.nickname || user.profile?.username || '')
const avatarPath = ref('')
const preview = ref('')
const busy = ref(false)
const ready = ref(!!user.profile)
const avatar = computed(() => media(user.profile?.avatar || user.config?.site_logo || ''))

onMounted(async () => {
  try {
    await Promise.all([user.fetchProfile(), user.fetchConfig()])
    if (!preview.value) nickname.value = user.profile?.nickname || user.profile?.username || ''
  } finally {
    ready.value = true
  }
})

function pick() {
  if (busy.value) return
  fileRef.value?.click()
}

function pathOf(value) {
  const match = String(value || '').match(/(\/uploads\/[^\s?#]+)/i)
  return match ? match[1] : ''
}

function compress(file, max = 1200, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      let width = image.naturalWidth || image.width
      let height = image.naturalHeight || image.height
      if (!width || !height) {
        reject(new Error('bad image'))
        return
      }
      const scale = Math.min(1, max / Math.max(width, height))
      width = Math.max(1, Math.round(width * scale))
      height = Math.max(1, Math.round(height * scale))
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        reject(new Error('canvas'))
        return
      }
      ctx.drawImage(image, 0, 0, width, height)
      canvas.toBlob((blob) => {
        blob ? resolve(blob) : reject(new Error('compress'))
      }, 'image/jpeg', quality)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('load'))
    }
    image.src = url
  })
}

async function onFile(event) {
  const input = event.target
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  if (file.size > 8 * 1024 * 1024) {
    showToast(t('avatarTooLarge'))
    return
  }
  busy.value = true
  showLoadingToast({ message: t('uploading'), forbidClick: true, duration: 0 })
  try {
    let blob
    try {
      blob = await compress(file)
    } catch {
      blob = file
    }
    if (preview.value) URL.revokeObjectURL(preview.value)
    preview.value = URL.createObjectURL(blob)
    const upload = new File([blob], 'avatar.jpg', { type: 'image/jpeg' })
    const res = await api.uploadImage(upload)
    const path = res?.data?.path || pathOf(res?.data?.url || '')
    if (!path) throw new Error('bad url')
    avatarPath.value = path
    closeToast()
    showToast(t('avatarReady'))
  } catch {
    closeToast()
    preview.value = ''
    avatarPath.value = ''
  } finally {
    busy.value = false
  }
}

async function save() {
  const name = nickname.value.trim()
  if (!name) return showToast(t('nickname'))
  busy.value = true
  try {
    const payload = { nickname: name, lang: String(locale.value || 'ja') }
    if (avatarPath.value) payload.avatar = avatarPath.value
    await api.updateProfile(payload)
    await user.fetchProfile()
    avatarPath.value = ''
    showSuccessToast(t('saved'))
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.first {
  margin-top:10px;
  text-align:center
}
.boot { display: grid; justify-items: center; gap: 12px; padding: 18px 16px 22px; }
.boot .face { width: 88px; height: 88px; border-radius: 50%; }
.boot .line { justify-self: center; }
.avatar-pick {
  position:relative;
  width:88px;
  height:88px;
  margin:4px auto 0;
  padding:0;
  border:0;
  background:transparent;
  cursor:pointer
}
.avatar-pick:disabled {
  opacity:.7;
  cursor:wait
}
.face {
  width:88px;
  height:88px;
  border-radius:50%;
  overflow:hidden;
  display:grid;
  place-items:center;
  background:var(--gold-soft);
  color:var(--gold);
  border:1px solid var(--line)
}
.face img {
  width:100%;
  height:100%;
  object-fit:cover;
  display:block
}
.letter {
  font-size:28px;
  font-weight:700;
  text-transform:uppercase
}
.cam {
  position:absolute;
  right:-2px;
  bottom:-2px;
  width:28px;
  height:28px;
  border-radius:50%;
  display:grid;
  place-items:center;
  background:var(--bg-elevated);
  color:var(--gold);
  border:1px solid var(--line);
  box-shadow:0 1px 3px #0000000f
}
.cam .app-icon {
  color:inherit
}
.tip {
  margin:12px 0 16px;
  font-size:12px;
  color:var(--muted)
}
.file {
  position:absolute;
  width:0;
  height:0;
  opacity:0;
  pointer-events:none
}
.btn {
  margin-top:10px
}
.van-cell {
  background:var(--bg-soft)!important;
  padding-left:12px!important;
  padding-right:12px!important;
  border-radius:6px;
  text-align:left;
  margin-bottom:8px
}

</style>
