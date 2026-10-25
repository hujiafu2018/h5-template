import request from '../../../utils/request'

export function queryOfferByToken(token) {
  return request.post('/jixu/offer/queryByToken', { token })
}

/** 入职填表邀请（roster/edit?token=）：按入职单 token 查详情 */
export function queryOnboardingByToken(token) {
  return request.post('/jixu/onboarding/queryByToken', { token })
}

export function acceptOffer(offerId) {
  return request.post('/jixu/offer/accept', { offerId })
}

export function rejectOffer(offerId) {
  return request.post('/jixu/offer/reject', { offerId })
}

export function queryOnboardingByOfferId(offerId) {
  return request.post('/jixu/offer/onboarding/queryByOfferId', { offerId })
}

/** @deprecated 旧 Offer 链路；roster/edit 请用 saveOnboardingDraftById */
export function saveOnboardingDraft(offerId, formData) {
  return request.post('/jixu/offer/onboarding/saveDraft', { offerId, formData })
}

export function saveOnboardingDraftById(onboardingId, formData) {
  return request.post('/jixu/onboarding/saveDraft', { onboardingId, formData })
}

/** @deprecated 旧 Offer 链路；roster/edit 请用 submitOnboardingById */
export function submitOnboarding(offerId) {
  return request.post('/jixu/offer/onboarding/submit', { offerId })
}

export function submitOnboardingById(onboardingId) {
  return request.post('/jixu/onboarding/submit', { onboardingId })
}

export function getUploadSignature(dir) {
  return request.get('/core/file/oss/miniProgramPolicy', {
    dir,
    loading: 'no',
  })
}

export function createEmployeeRoster(formData) {
  return request.post('/jixu/employeeRoster/create', formData)
}
