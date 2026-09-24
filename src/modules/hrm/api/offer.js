import request from '../../../utils/request'

export function queryOfferByToken(token) {
  return request.post('/jixu/offer/queryByToken', { token })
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

export function saveOnboardingDraft(offerId, formData) {
  return request.post('/jixu/offer/onboarding/saveDraft', { offerId, formData })
}

export function submitOnboarding(offerId) {
  return request.post('/jixu/offer/onboarding/submit', { offerId })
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
