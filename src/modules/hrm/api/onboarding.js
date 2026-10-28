import request from '../../../utils/request'

export function queryOnboardingByToken(token) {
  return request.post('/jixu/onboarding/queryByToken', { token })
}

export function queryOnboardingById(onboardingId) {
  return request.post('/jixu/onboarding/queryById', { onboardingId })
}

/** 兼容：已接受 Offer 后凭 offerId 找回入职单，新流程优先 queryById */
export function queryOnboardingByOfferId(offerId) {
  return request.post('/jixu/offer/onboarding/queryByOfferId', { offerId })
}

export function saveOnboardingDraft(onboardingId, formData) {
  return request.post('/jixu/onboarding/saveDraft', { onboardingId, formData })
}

export function submitOnboarding(onboardingId) {
  return request.post('/jixu/onboarding/submit', { onboardingId })
}

export async function queryAreaOptions(parentId = 1) {
  const result = await request.get('/core/area/list', { parentId }, { legacyResponse: true })
  const list = Array.isArray(result) ? result : result?.retdata || result?.data || result?.list || []
  return list.map((item) => ({ id: item.id, name: item.name || item.value }))
}
