import { getBaseURL } from '../config/env'

const DEFAULT_TIMEOUT = 15000

function createRequestError(message, payload) {
  const error = new Error(message || '请求失败')
  error.payload = payload
  return error
}

function mergeHeaders(configHeaders = {}, body, authToken = localStorage.getItem('xtoken')) {
  const headers = {
    ...configHeaders,
  }

  if (authToken) {
    headers.xtoken = authToken
  }

  if (body != null && !(body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json'
  }

  return headers
}

function buildUrl(url, params) {
  const normalizedUrl = `${getBaseURL()}${url}`

  if (!params || !Object.keys(params).length) {
    return normalizedUrl
  }

  const searchParams = new URLSearchParams()

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') {
      return
    }

    if (Array.isArray(value)) {
      value.forEach((item) => searchParams.append(key, item))
    } else {
      searchParams.append(key, value)
    }
  })

  const query = searchParams.toString()
  return query ? `${normalizedUrl}?${query}` : normalizedUrl
}

function normalizeBody(data) {
  if (data == null || data instanceof FormData || data instanceof URLSearchParams) {
    return data
  }

  return JSON.stringify(data)
}

async function parseResponse(response, config) {
  if (config.responseType === 'blob') {
    return response.blob()
  }

  const text = await response.text()
  const payload = text ? JSON.parse(text) : null

  if (!payload || typeof payload !== 'object') {
    throw createRequestError('接口返回格式异常', payload)
  }

  // 少量旧接口（如区域接口）使用 errCode/retdata 协议，按请求标记定向解包。
  if (config.legacyResponse) {
    const legacyCode = Number(payload.errCode ?? payload.err_code)
    if (legacyCode === 0) {
      return payload.retdata ?? payload.data
    }

    throw createRequestError(payload.errMsg || payload.err_msg || '请求失败', payload)
  }

  const code = Number(payload.code)

  if (code === 0 && payload.success !== false) {
    return payload.data
  }

  throw createRequestError(payload.message || '请求失败', payload)
}

async function request(config) {
  const controller = new AbortController()
  const timeout = config.timeout ?? DEFAULT_TIMEOUT
  const timer = window.setTimeout(() => controller.abort(), timeout)
  const body = normalizeBody(config.data)

  try {
    const response = await fetch(buildUrl(config.url, config.params), {
      method: config.method || 'GET',
      headers: mergeHeaders(config.headers, body, config.authToken),
      body,
      signal: controller.signal,
      credentials: config.credentials || 'same-origin',
    })

    if (!response.ok) {
      throw createRequestError(`网络异常：${response.status}`, {
        status: response.status,
      })
    }

    return await parseResponse(response, config)
  } catch (error) {
    if (error.name === 'AbortError') {
      throw createRequestError('请求超时，请稍后重试')
    }

    throw error
  } finally {
    window.clearTimeout(timer)
  }
}

export default {
  get(url, params, config = {}) {
    return request({
      ...config,
      url,
      params,
      method: 'GET',
    })
  },

  post(url, data, config = {}) {
    return request({
      ...config,
      url,
      data,
      method: 'POST',
    })
  },

  put(url, data, config = {}) {
    return request({
      ...config,
      url,
      data,
      method: 'PUT',
    })
  },

  patch(url, data, config = {}) {
    return request({
      ...config,
      url,
      data,
      method: 'PATCH',
    })
  },

  delete(url, config = {}) {
    return request({
      ...config,
      url,
      method: 'DELETE',
    })
  },

  request,
}
