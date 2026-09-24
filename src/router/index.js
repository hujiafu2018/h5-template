import { createRouter, createWebHashHistory } from 'vue-router'
import { moduleRoutes } from '@/modules'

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

export default router
