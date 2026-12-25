import request from '@/utils/venusRequest'

export function querySwitchLoginToPosition() {
  return request.post('/jixu/loginQuery/querySwitchLoginToPosition')
}

export function switchLoginToPosition(data) {
  return request.post('/jixu/login/switchLoginToPosition', data)
}
