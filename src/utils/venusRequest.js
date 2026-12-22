import router from '@/router'
import request from './request'
import { clearVenusToken, getVenusLoginLocation, getVenusToken } from './venusAuth'

async function send(config) {
  const { authenticated = true, ...requestConfig } = config
  const token = authenticated ? getVenusToken() : null

  try {
    return await request.request({
      ...requestConfig,
      authToken: token || '',
    })
  } catch (error) {
    const unauthorized = Number(error.payload?.code ?? error.payload?.status) === 401

    // 并行请求返回的旧凭证错误不能清除重新登录后的凭证。
    if (authenticated && unauthorized && token === getVenusToken()) {
      clearVenusToken()
      const route = router.currentRoute.value
      if (route.meta.requiresVenusAuth) {
        void router.replace(route.name === 'IamVenusSwitchPosition'
          ? { name: 'IamVenusAuthByPhone', query: route.query }
          : getVenusLoginLocation(route))
      }
    }

    throw error
  }
}

export default {
  get(url, params, config = {}) {
    return send({ ...config, url, params, method: 'GET' })
  },

  post(url, data, config = {}) {
    return send({ ...config, url, data, method: 'POST' })
  },
}
