import { createRouter, createWebHashHistory } from 'vue-router'
import { moduleRoutes } from '@/modules'
import { getVenusLoginLocation, getVenusToken } from '@/utils/venusAuth'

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
  if (to.meta.requiresVenusAuth && !getVenusToken()) {
    return getVenusLoginLocation(to)
  }
})

export default router
