// 使用独立的存储键，Venus 的登录状态与其他 H5 应用隔离。
const TOKEN_KEY = 'venus_xtoken'
const TENANT_KEY = 'venus_tenantId'

export function getVenusToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function getVenusTenantId() {
  return localStorage.getItem(TENANT_KEY)
}

export function setVenusToken(token, tenantId) {
  localStorage.setItem(TENANT_KEY, String(tenantId))
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearVenusToken() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(TENANT_KEY)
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
