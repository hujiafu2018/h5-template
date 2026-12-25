import { createRouter, createWebHashHistory } from 'vue-router'
import { moduleRoutes } from '@/modules'
import { getVenusLoginLocation, getVenusTenantId, getVenusToken } from '@/utils/venusAuth'

const routes = [
  {
    path: '/',
    redirect: '/hrm/roster/edit',
  },
  ...moduleRoutes,
]

const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior() {
    return { top: 0 }
  },
})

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
