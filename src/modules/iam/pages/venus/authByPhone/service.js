import request from '@/utils/venusRequest'

export function sendPhoneCaptcha(data) {
  return request.post('/jixu/auth/sendPhoneCaptcha', data, { authenticated: false })
}

export function authByPhoneCaptcha(data) {
  return request.post('/jixu/auth/authByPhoneCaptcha', data, { authenticated: false })
}

export function loginToPosition(data) {
  return request.post('/jixu/login/thpLoginToPosition', data, { authenticated: false })
}
