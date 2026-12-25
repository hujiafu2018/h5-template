import request from '@/utils/venusRequest'

export function queryChannelActivityDetail(id) {
  return request.post('/qinglong/tasting/order/queryOrderById', { id })
}

export function queryChannelActivityPhotos(id) {
  return request.post('/qinglong/tasting/order/queryPhotoByOrderId', { id })
}

export function queryHaigeParticipants(id) {
  return request.post('/qinglong/hghw/order/person/list', { id })
}

export function queryChannelActivityReimbursement(id) {
  return request.post(
    '/qinglong/tasting/writeoff/mealsFeeAudit/queryDetailByWriteoffOrderId',
    { id },
    { timeout: 60000 },
  )
}

export function queryChannelActivitySales(id) {
  const activityId = Number.isSafeInteger(Number(id)) ? Number(id) : id
  return request.post('/taozhu/trade/instance/storeStayScanSale/queryActivitySummary', { activityId })
}
