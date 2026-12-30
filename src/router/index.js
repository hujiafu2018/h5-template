import { createRouter, createWebHashHistory } from 'vue-router'
import { moduleRoutes } from '@/modules'
import { getVenusLoginLocation, getVenusTenantId, getVenusToken } from '@/utils/venusAuth'

const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'H5Home',
      component: () => import('@/views/Home.vue'),
      meta: { title: '首页' },
    },
    ...moduleRoutes,
    {
      path: '/:pathMatch(.*)*',
      name: 'H5NotFound',
      component: () => import('@/views/NotFound.vue'),
      meta: { title: '页面不存在' },
    },
  ],
  scrollBehavior() {
    return { top: 0 }
  },
})

// 暂时沿用 Venus 的身份认证、回跳和租户切换规则。
router.beforeEach((to) => {
  if (!to.meta.requiresVenusAuth) return
  if (!getVenusToken()) {
    if (to.name === 'IamVenusSwitchPosition') {
      return { name: 'IamVenusAuthByPhone', query: to.query }
    }
    return getVenusLoginLocation(to)
  }

  const targetTenantId = to.query.targetTenantId
  if (to.name !== 'IamVenusSwitchPosition' && targetTenantId && Number(targetTenantId) !== Number(getVenusTenantId())) {
    return {
      name: 'IamVenusSwitchPosition',
      query: { targetTenantId, redirect: to.fullPath },
    }
  }
})

export default router
