// 使用独立的存储键，Venus 的登录状态与其他 H5 应用隔离。
const TOKEN_KEY = 'venus_xtoken'

export function getVenusToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setVenusToken(token) {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearVenusToken() {
  localStorage.removeItem(TOKEN_KEY)
}

export function getVenusLoginLocation(route) {
  const { targetTenantId } = route.query

  return {
    name: 'IamVenusAuthByPhone',
    query: {
      redirect: route.fullPath,
      ...(targetTenantId ? { targetTenantId } : {}),
    },
  }
}
