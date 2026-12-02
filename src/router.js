import { createRouter, createWebHashHistory } from 'vue-router'

function tokenUid() {
  const token = localStorage.getItem('token') || ''
  if (!token) return -1
  try {
    const part = token.split('.')[1] || ''
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/'))
    const payload = JSON.parse(json)
    return Number(payload.uid ?? -1)
  } catch {
    return -1
  }
}

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/login', name: 'login', component: () => import('@/views/Login.vue') },
    { path: '/register', name: 'register', component: () => import('@/views/Register.vue') },
    {
      path: '/',
      component: () => import('@/components/TabLayout.vue'),
      children: [
        { path: '', redirect: '/home' },
        { path: 'home', name: 'home', component: () => import('@/views/Home.vue') },
        { path: 'companions', name: 'companions', component: () => import('@/views/Companions.vue') },
        { path: 'videos', name: 'videos', component: () => import('@/views/Videos.vue') },
        { path: 'discover', name: 'discover', component: () => import('@/views/Discover.vue') },
        { path: 'mine', name: 'mine', component: () => import('@/views/Mine.vue') },
      ],
    },
    { path: '/companion/:id', name: 'companion-detail', component: () => import('@/views/CompanionDetail.vue') },
    { path: '/video/:id', name: 'video-detail', component: () => import('@/views/VideoDetail.vue') },
    { path: '/wallet', name: 'wallet', component: () => import('@/views/Wallet.vue') },
    { path: '/recharge', name: 'recharge', component: () => import('@/views/Recharge.vue') },
    { path: '/withdraw', name: 'withdraw', component: () => import('@/views/Withdraw.vue') },
    { path: '/banks', name: 'banks', component: () => import('@/views/Banks.vue') },
    { path: '/ledgers', name: 'ledgers', component: () => import('@/views/Ledgers.vue') },
    { path: '/orders', name: 'orders', component: () => import('@/views/MyOrders.vue') },
    { path: '/lottery/:id', name: 'lottery', component: () => import('@/views/Lottery.vue') },
    { path: '/notices', name: 'notices', component: () => import('@/views/Notices.vue') },
    { path: '/settings', name: 'settings', component: () => import('@/views/Settings.vue') },
    { path: '/profile', name: 'profile', component: () => import('@/views/Profile.vue') },
    { path: '/security', name: 'security', component: () => import('@/views/Security.vue') },
    { path: '/service', name: 'service', component: () => import('@/views/Service.vue') },
  ],
})

router.beforeEach((to, from, next) => {
  const need = ['/mine', '/wallet', '/recharge', '/withdraw', '/banks', '/settings', '/security', '/profile', '/orders', '/ledgers', '/lottery']
  const guestBlock = ['/wallet', '/recharge', '/withdraw', '/banks', '/ledgers', '/orders']
  const uid = tokenUid()
  if (need.some((path) => to.path === path || to.path.startsWith(path + '/')) && uid < 0) {
    return next({ path: '/login', query: { redirect: to.fullPath } })
  }
  if (guestBlock.some((path) => to.path === path || to.path.startsWith(path + '/')) && uid === 0) {
    return next({ path: '/login', query: { redirect: to.fullPath } })
  }
  next()
})

export default router
