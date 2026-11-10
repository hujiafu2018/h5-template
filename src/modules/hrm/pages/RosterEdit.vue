<script setup>
import { computed, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { getUploadSignature } from '../api/offer'
import {
  queryOnboardingById,
  queryOnboardingByToken,
  queryAreaOptions,
  saveOnboardingDraft,
  submitOnboarding,
} from '../api/onboarding'

const route = useRoute()

if (typeof document !== 'undefined') {
  document.title = '入职信息登记表'
}

const loading = ref(false)
const actionLoading = ref('')
const errorMessage = ref('')
const isMobile = ref(isMobileDevice())
const savedAt = ref('')
const currentAddressDetail = ref('')
const uploadDir = 'hrm/onboarding'
const areaOptions = reactive({
  provinces: [],
  bankCities: [],
  bank2Cities: [],
  socialSecurityCities: [],
  currentAddressCities: [],
  currentAddressDistricts: [],
  nativePlaceCities: [],
  nativePlaceDistricts: [],
})
const areaSelections = reactive({
  bankProvinceId: '',
  bankCityId: '',
  bank2ProvinceId: '',
  bank2CityId: '',
  socialSecurityProvinceId: '',
  socialSecurityCityId: '',
  currentAddressProvinceId: '',
  currentAddressCityId: '',
  currentAddressDistrictId: '',
  nativePlaceProvinceId: '',
  nativePlaceCityId: '',
  nativePlaceDistrictId: '',
})

const form = reactive({
  actualRegularizationDate: '',
  age: '',
  approveTime: '',
  bank2AccountCity: '',
  bank2AccountNumber: '',
  bank2BranchName: '',
  bank2Name: '',
  bankAccountCity: '',
  bankAccountImage: '',
  bankAccountNumber: '',
  bankBranchName: '',
  bankName: '',
  birthday: '',
  cancelReason: '',
  cancelTime: '',
  companyId: '',
  contractCompanyId: '',
  contractTerm: '',
  contractType: '',
  currentAddress: '',
  currentContractEndDate: '',
  currentContractStartDate: '',
  degreeCertificate: '',
  departmentId: '',
  educationCertificate: '',
  educationLevel: '',
  educationType: '',
  email: '',
  emergencyContactName: '',
  emergencyContactPhone: '',
  emergencyContactRelation: '',
  employeePhone: '',
  employeePhoto: '',
  employeeType: '',
  expectedHireDate: '',
  fertilityStatus: '',
  firstJobDate: '',
  gender: '',
  graduateSchool: '',
  graduationDate: '',
  hasChildren: '',
  householdType: '',
  id: '',
  idCardAddress: '',
  idCardBackImage: '',
  idCardFrontImage: '',
  idCardName: '',
  idCardNumber: '',
  idCardValidDate: '',
  isSecondChild: '',
  jobGrade: '',
  jobLevel: '',
  maritalStatus: '',
  name: '',
  nation: '',
  nativePlace: '',
  offerId: '',
  officeLocation: '',
  physicalExamReport: '',
  plannedRegularizationDate: '',
  politicalStatusId: '',
  positionId: '',
  positionName: '',
  positionSeries: '',
  previousContractEndDate: '',
  previousContractStartDate: '',
  previousEmployer: '',
  primaryIndustryBackground: '',
  probationEndDate: '',
  probationMonths: '',
  recruitmentChannel: '',
  rejectReason: '',
  remarks: '',
  rosteredTime: '',
  secondaryIndustryBackground: '',
  socialSecurityLocation: '',
  status: '',
  studiedMajor: '',
  submitTime: '',
  supervisorEmployeeId: '',
  taxCertificate: '',
  workCode: '',
  workExperienceYears: '',
})

const uploadState = reactive({})

const numberFields = new Set([
  'age',
  'companyId',
  'contractCompanyId',
  'contractType',
  'departmentId',
  'educationLevel',
  'educationType',
  'employeeType',
  'fertilityStatus',
  'gender',
  'hasChildren',
  'id',
  'isSecondChild',
  'maritalStatus',
  'offerId',
  'politicalStatusId',
  'positionId',
  'probationMonths',
  'status',
  'supervisorEmployeeId',
  'workExperienceYears',
])

const dateFields = new Set([
  'actualRegularizationDate',
  'approveTime',
  'birthday',
  'cancelTime',
  'currentContractEndDate',
  'currentContractStartDate',
  'expectedHireDate',
  'firstJobDate',
  'graduationDate',
  'idCardValidDate',
  'plannedRegularizationDate',
  'previousContractEndDate',
  'previousContractStartDate',
  'probationEndDate',
  'rosteredTime',
  'submitTime',
])

const decimalFields = new Set(['workExperienceYears'])
// 关联主键和审批结果由服务端维护，不作为员工填写内容保存。
const systemFields = new Set([
  'id', 'offerId', 'status', 'approveTime', 'cancelReason', 'cancelTime',
  'rejectReason', 'rosteredTime', 'submitTime',
])
// HR 建单/审核维护字段 + 后台派生字段：候选人草稿不回写
const hrLockedFields = new Set([
  'companyId', 'departmentId', 'positionId', 'positionName', 'supervisorEmployeeId',
  'employeeType', 'jobGrade', 'jobLevel', 'positionSeries',
  'probationMonths', 'probationEndDate', 'plannedRegularizationDate', 'actualRegularizationDate',
  'workCode', 'expectedHireDate', 'recruitmentChannel', 'officeLocation',
  'age', 'workExperienceYears',
  // 合同由人事维护，候选人填表不展示、不回写
  'contractType', 'contractTerm', 'contractCompanyId',
  'currentContractStartDate', 'currentContractEndDate',
  'previousContractStartDate', 'previousContractEndDate',
  // 与「是否有子女」重复，填表只保留 hasChildren
  'fertilityStatus',
  // 教育类型候选人不必填
  'educationType',
])
const statusLabels = {
  10: '待填表', 20: '填表中', 30: '已提交', 40: '驳回',
  50: '通过', 60: '已入职', 70: '取消', 80: '过期',
}
const workflowFields = [
  ['submitTime', '提交时间'], ['approveTime', '审核通过时间'],
  ['rosteredTime', '确认入职时间'], ['cancelTime', '取消时间'],
]
// 编辑权限取入职资料状态。
const readonly = computed(() => (
  loading.value || Boolean(errorMessage.value)
  || (hasValue(form.status) && ![10, 20, 40].includes(Number(form.status)))
))
const readonlyTip = computed(() => `入职状态：${statusLabel.value}，当前资料仅供查看。`)

const statusLabel = computed(() => statusLabels[Number(form.status)] || (hasValue(form.status) ? '未知状态' : '待填表'))
const isUploading = computed(() => Object.values(uploadState).some(Boolean))

const nationOptions = [
  '汉族',
  '蒙古族',
  '回族',
  '藏族',
  '维吾尔族',
  '苗族',
  '彝族',
  '壮族',
  '布依族',
  '朝鲜族',
  '满族',
  '侗族',
  '瑶族',
  '白族',
  '土家族',
  '哈尼族',
  '哈萨克族',
  '傣族',
  '黎族',
  '傈僳族',
  '佤族',
  '畲族',
  '高山族',
  '拉祜族',
  '水族',
  '东乡族',
  '纳西族',
  '景颇族',
  '柯尔克孜族',
  '土族',
  '达斡尔族',
  '仫佬族',
  '羌族',
  '布朗族',
  '撒拉族',
  '毛南族',
  '仡佬族',
  '锡伯族',
  '阿昌族',
  '普米族',
  '塔吉克族',
  '怒族',
  '乌孜别克族',
  '俄罗斯族',
  '鄂温克族',
  '德昂族',
  '保安族',
  '裕固族',
  '京族',
  '塔塔尔族',
  '独龙族',
  '鄂伦春族',
  '赫哲族',
  '门巴族',
  '珞巴族',
  '基诺族',
]

const householdTypeOptions = ['本地城镇', '本地农村', '外地城镇', '外地农村']

const industryBackgroundOptions = [
  '互联网大厂',
  '其他互联网',
  '白酒',
  '其他酒水',
  '零售快消',
  '保险金融',
  '其他',
]

const educationLevelOptions = [
  { label: '初中及以下', value: 10 },
  { label: '高中/中专', value: 20 },
  { label: '大专', value: 30 },
  { label: '本科', value: 40 },
  { label: '硕士', value: 50 },
  { label: '博士', value: 60 },
]

const politicalStatusOptions = [
  { label: '党员', value: 1 },
  { label: '预备党员', value: 2 },
  { label: '民主党派', value: 3 },
  { label: '团员', value: 4 },
  { label: '群众', value: 5 },
  { label: '其他', value: 6 },
]

/** 枚举型数字字段：≤0 / -1 为未填哨兵，展示与下拉都按空处理（hasChildren / isSecondChild 的 0=否除外） */
const enumEmptyIfNonPositive = new Set([
  'politicalStatusId', 'fertilityStatus', 'educationType', 'educationLevel',
  'gender', 'maritalStatus', 'employeeType', 'contractType', 'probationMonths',
])

const emergencyRelationOptions = [
  '父母', '配偶', '子女', '兄弟姐妹', '朋友', '同事', '其他',
]

const bankNameOptions = [
  '中国工商银行', '中国农业银行', '中国银行', '中国建设银行', '交通银行',
  '招商银行', '浦发银行', '中信银行', '中国光大银行', '华夏银行',
  '中国民生银行', '广发银行', '兴业银行', '平安银行', '浙商银行',
  '渤海银行', '恒丰银行', '北京银行', '上海银行', '江苏银行',
  '南京银行', '宁波银行', '杭州银行', '成都银行', '重庆银行',
]

const uploadFields = [
  ['employeePhoto', '员工照片', 'image/*'],
  ['idCardFrontImage', '身份证正面', 'image/*'],
  ['idCardBackImage', '身份证反面', 'image/*'],
  ['bankAccountImage', '银行卡照片', 'image/*'],
  ['educationCertificate', '学历证书', '*/*'],
  ['degreeCertificate', '学位证书', '*/*'],
  ['physicalExamReport', '体检报告', '*/*'],
  ['taxCertificate', '前公司离职证明', '*/*'],
]
const multiUploadFields = new Set(['bankAccountImage', 'physicalExamReport'])

const requiredFields = [
  ['idCardName', '身份证姓名'], ['idCardNumber', '身份证号'], ['birthday', '出生日期'],
  ['gender', '性别'], ['nation', '民族'], ['nativePlace', '籍贯'], ['householdType', '户籍类型'],
  ['idCardAddress', '身份证地址'], ['currentAddress', '现居住地址'], ['idCardValidDate', '身份证有效期'],
  ['maritalStatus', '婚姻状况'], ['educationLevel', '学历'], ['graduateSchool', '毕业学校'],
  ['studiedMajor', '专业'], ['graduationDate', '毕业日期'], ['firstJobDate', '首次工作日期'],
  ['emergencyContactName', '联系人'], ['emergencyContactPhone', '联系电话'],
  ['emergencyContactRelation', '关系'], ['bankName', '开户行'],
  ['bankAccountCity', '开户城市'], ['bankBranchName', '支行名称'],
  ['bankAccountNumber', '银行卡号'], ['bank2Name', '开户行'],
  ['bank2AccountCity', '开户城市'], ['bank2BranchName', '支行名称'],
  ['bank2AccountNumber', '银行卡号'], ['politicalStatusId', '政治面貌'],
  ['hasChildren', '是否有子女'], ['previousEmployer', '上一家公司'],
  ['primaryIndustryBackground', '主要行业背景'], ['secondaryIndustryBackground', '次要行业背景'],
  ...uploadFields.map(([field, label]) => [field, label]),
]

const readonlyFields = [
  ['name', '姓名'],
  ['employeePhone', '手机号'],
  ['positionName', '岗位'],
]

const completionFields = [
  ['idCardName', '身份证姓名'],
  ['idCardNumber', '身份证号'],
  ['birthday', '出生日期'],
  ['gender', '性别'],
  ['currentAddress', '现居住地址'],
  ['emergencyContactName', '紧急联系人'],
  ['emergencyContactPhone', '紧急联系人电话'],
  ['emergencyContactRelation', '紧急联系人关系'],
  ['bankName', '开户行'],
  ['bankAccountNumber', '银行卡号'],
]

const token = computed(() => {
  const queryToken = route.query.token
  return typeof queryToken === 'string' ? queryToken.trim() : ''
})

const routeOnboardingId = computed(() => {
  const value = route.query.onboardingId
  if (typeof value !== 'string' || !value.trim()) {
    return ''
  }
  return value.trim()
})

const currentOnboardingId = computed(() => form.id || routeOnboardingId.value)

const completion = computed(() => {
  const done = completionFields.filter(([key]) => hasValue(form[key])).length
  return Math.round((done / completionFields.length) * 100)
})

if (isMobile.value) {
  initialize()
}

async function initialize() {
  if (!isMobile.value) {
    return
  }

  loading.value = true
  errorMessage.value = ''

  try {
    areaOptions.provinces = await queryAreaOptions(1)
    let onboarding = null

    // 直建邀请：#/hrm/roster/edit?token=xxx → /onboarding/queryByToken
    // Offer 同意后：#/hrm/roster/edit?onboardingId=xxx → /onboarding/queryById
    if (token.value) {
      onboarding = await queryOnboardingByToken(token.value)
    } else if (routeOnboardingId.value) {
      onboarding = await queryOnboardingById(getOnboardingId())
    } else {
      throw new Error('链接缺少 token 或 onboardingId')
    }

    if (!onboarding?.id && !onboarding?.onboardingId) {
      throw new Error('入职单不存在或邀请已失效')
    }
    applyOnboarding(onboarding)
  } catch (error) {
    errorMessage.value = error.message || '入职资料加载失败'
  } finally {
    loading.value = false
  }
}

async function handleAreaProvinceChange(type) {
  if (type === 'currentAddress') {
    areaSelections.currentAddressCityId = ''
    areaSelections.currentAddressDistrictId = ''
    areaOptions.currentAddressCities = areaSelections.currentAddressProvinceId
      ? await queryAreaOptions(areaSelections.currentAddressProvinceId)
      : []
    areaOptions.currentAddressDistricts = []
    updateCurrentAddress()
    return
  }
  if (type === 'nativePlace') {
    areaSelections.nativePlaceCityId = ''
    areaSelections.nativePlaceDistrictId = ''
    areaOptions.nativePlaceCities = areaSelections.nativePlaceProvinceId
      ? await queryAreaOptions(areaSelections.nativePlaceProvinceId)
      : []
    areaOptions.nativePlaceDistricts = []
    updateNativePlace()
    return
  }
  const provinceId = type === 'bank'
    ? areaSelections.bankProvinceId
    : type === 'bank2' ? areaSelections.bank2ProvinceId : areaSelections.socialSecurityProvinceId
  const citiesKey = type === 'bank'
    ? 'bankCities'
    : type === 'bank2' ? 'bank2Cities' : 'socialSecurityCities'
  const cityIdKey = type === 'bank'
    ? 'bankCityId'
    : type === 'bank2' ? 'bank2CityId' : 'socialSecurityCityId'
  const formKey = type === 'bank'
    ? 'bankAccountCity'
    : type === 'bank2' ? 'bank2AccountCity' : 'socialSecurityLocation'
  areaSelections[cityIdKey] = ''
  areaOptions[citiesKey] = provinceId ? await queryAreaOptions(provinceId) : []
  const province = areaOptions.provinces.find((item) => String(item.id) === String(provinceId))
  form[formKey] = province?.name || ''
}

async function handleAreaCityChange(type) {
  if (type === 'currentAddress') {
    areaSelections.currentAddressDistrictId = ''
    areaOptions.currentAddressDistricts = areaSelections.currentAddressCityId
      ? await queryAreaOptions(areaSelections.currentAddressCityId)
      : []
    updateCurrentAddress()
    return
  }
  if (type === 'nativePlace') {
    areaSelections.nativePlaceDistrictId = ''
    areaOptions.nativePlaceDistricts = areaSelections.nativePlaceCityId
      ? await queryAreaOptions(areaSelections.nativePlaceCityId)
      : []
    updateNativePlace()
    return
  }
  const provinceId = type === 'bank'
    ? areaSelections.bankProvinceId
    : type === 'bank2' ? areaSelections.bank2ProvinceId : areaSelections.socialSecurityProvinceId
  const cityId = type === 'bank'
    ? areaSelections.bankCityId
    : type === 'bank2' ? areaSelections.bank2CityId : areaSelections.socialSecurityCityId
  const cities = type === 'bank'
    ? areaOptions.bankCities
    : type === 'bank2' ? areaOptions.bank2Cities : areaOptions.socialSecurityCities
  const formKey = type === 'bank'
    ? 'bankAccountCity'
    : type === 'bank2' ? 'bank2AccountCity' : 'socialSecurityLocation'
  const province = areaOptions.provinces.find((item) => String(item.id) === String(provinceId))
  const city = cities.find((item) => String(item.id) === String(cityId))
  form[formKey] = [province?.name, city?.name].filter(Boolean).join('-')
}

function updateCurrentAddress() {
  const province = areaOptions.provinces.find((item) => String(item.id) === String(areaSelections.currentAddressProvinceId))
  const city = areaOptions.currentAddressCities.find((item) => String(item.id) === String(areaSelections.currentAddressCityId))
  const district = areaOptions.currentAddressDistricts.find((item) => String(item.id) === String(areaSelections.currentAddressDistrictId))
  const prefix = [province?.name, city?.name, district?.name].filter(Boolean).join('-')
  form.currentAddress = [prefix, currentAddressDetail.value.trim()].filter(Boolean).join('')
}

function updateNativePlace() {
  const province = areaOptions.provinces.find((item) => String(item.id) === String(areaSelections.nativePlaceProvinceId))
  const city = areaOptions.nativePlaceCities.find((item) => String(item.id) === String(areaSelections.nativePlaceCityId))
  const district = areaOptions.nativePlaceDistricts.find((item) => String(item.id) === String(areaSelections.nativePlaceDistrictId))
  form.nativePlace = [province?.name, city?.name, district?.name].filter(Boolean).join('-')
}

function isMobileDevice() {
  if (typeof navigator === 'undefined') {
    return false
  }

  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent,
  )
}

function applyOnboarding(data) {
  Object.keys(form).forEach((key) => {
    if (data[key] === undefined) return
    form[key] = data[key] === null ? '' : normalizeFieldValue(key, data[key])
  })
  // 入职单主键：接口可能返回 id 或 onboardingId
  if (!hasValue(form.id) && hasValue(data.onboardingId)) {
    form.id = data.onboardingId
  }
  // 兼容后端用 candidate* 字段返回候选人信息
  form.name = pickBestText(form.name, data.name, data.candidateName, data.employeeName)
  form.employeePhone = pickBestText(form.employeePhone, data.employeePhone, data.candidatePhone, data.phone)
  form.email = pickBestText(form.email, data.email, data.candidateEmail)
  form.positionName = pickBestText(form.positionName, data.positionName, data.position)
  if (!hasValue(form.expectedHireDate)) {
    form.expectedHireDate = normalizeDate(data.expectedOnboardDate || data.expectedHireDate)
  }
  // 空邮箱偶发存成「-」，不当成有效值
  if (form.email === '-' || form.email === '—') form.email = ''
}

function getOnboardingId() {
  const value = Number(currentOnboardingId.value)
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error('缺少有效的入职单，请重新打开邀请链接')
  }
  return value
}

function buildPayload() {
  const bankAccountNumber = String(form.bankAccountNumber || '').trim()
  const bank2AccountNumber = String(form.bank2AccountNumber || '').trim()
  if (hasValue(bankAccountNumber) && bankAccountNumber === bank2AccountNumber) {
    throw new Error('银行卡信息和银行卡二的银行卡号不能完全一致，请检查后再保存')
  }

  const payload = {}
  for (const [key, value] of Object.entries(form)) {
    if (systemFields.has(key) || hrLockedFields.has(key)) continue
    if (['idCardAddress', 'currentAddress'].includes(key) && !isValidAddressText(value)) {
      throw new Error('地址只能填写字母、数字、汉字、括号和横杠')
    }
    // 显式保存清空操作；数字和日期的空值不能发送空字符串。
    if (!hasValue(value)) {
      payload[key] = numberFields.has(key) || dateFields.has(key) ? null : ''
      continue
    }
    if (numberFields.has(key)) {
      const number = Number(value)
      if (!Number.isFinite(number) || (!decimalFields.has(key) && !Number.isSafeInteger(number))) {
        throw new Error('请检查数字字段，整数或编号必须为有效整数')
      }
      payload[key] = number
    } else if (dateFields.has(key)) {
      const date = normalizeDate(value)
      const parsed = new Date(`${date}T00:00:00Z`)
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
        throw new Error('请检查日期字段，填写有效日期')
      }
      payload[key] = `${date} 00:00:00`
    } else {
      payload[key] = String(value).trim()
    }
  }
  return payload
}

async function persistDraft(onboardingId, payload) {
  const data = await saveOnboardingDraft(onboardingId, payload)
  if (data) applyOnboarding(data)
  savedAt.value = formatTime(new Date())
}

async function handleSaveDraft() {
  if (actionLoading.value || isUploading.value || readonly.value) return
  actionLoading.value = 'save'
  try {
    await persistDraft(getOnboardingId(), buildPayload())
    window.alert('草稿已保存')
  } catch (error) {
    window.alert(error.message || '保存草稿失败')
  } finally {
    actionLoading.value = ''
  }
}

async function handleSubmit() {
  if (actionLoading.value || isUploading.value || readonly.value) return
  const missingFields = requiredFields.filter(([key]) => !hasValue(form[key]))
  clearRequiredFieldErrors()
  if (missingFields.length) {
    showRequiredFieldErrors(missingFields)
    return
  }
  actionLoading.value = 'submit'
  let draftSaved = false
  try {
    const onboardingId = getOnboardingId()
    // submit 只接收 onboardingId，必须先保存当前表单，保存失败时不提交。
    await persistDraft(onboardingId, buildPayload())
    draftSaved = true
    if (readonly.value) return
    const data = await submitOnboarding(onboardingId)
    if (data) applyOnboarding(data)
    if (!hasValue(data?.status)) form.status = 30
    window.alert(`入职资料当前状态：${statusLabel.value}`)
  } catch (error) {
    const message = error.message || '提交审核失败'
    window.alert(draftSaved ? `草稿已保存，提交未完成：${message}` : `保存草稿失败，未提交审核：${message}`)
  } finally {
    actionLoading.value = ''
  }
}

function clearRequiredFieldErrors() {
  if (typeof document === 'undefined') return
  document.querySelectorAll('.field-error').forEach((element) => element.classList.remove('field-error'))
}

function showRequiredFieldErrors(fields) {
  let firstField = null
  if (typeof document !== 'undefined') {
    const elements = Array.from(document.querySelectorAll('.roster-form label, .roster-form .upload-field'))
    fields.forEach(([key, label], index) => {
      const matches = elements.filter((element) => element.querySelector(':scope > span')?.textContent?.trim() === label)
      const field = matches[key.startsWith('bank2') ? 1 : 0]
      field?.classList.add('field-error')
      if (index === 0) firstField = field
    })
    firstField?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
  window.alert(`请先填写${fields[0][1]}`)
}

function hasValue(value) {
  return value !== undefined && value !== null && String(value).trim() !== ''
}

function sanitizeAddressText(value) {
  return String(value || '').replace(/[^A-Za-z0-9\u4e00-\u9fff()（）\-—－]/g, '')
}

function isValidAddressText(value) {
  return sanitizeAddressText(value) === String(value || '').trim()
}

function pickBestText(...values) {
  return String(values.find(hasValue) ?? '').trim()
}

function normalizeFieldValue(key, value) {
  if (numberFields.has(key)) {
    const number = Number(value)
    if (!Number.isFinite(number)) return ''
    if (enumEmptyIfNonPositive.has(key) && number <= 0) return ''
    return number
  }
  if (dateFields.has(key) && !systemFields.has(key)) {
    return normalizeDate(value)
  }
  return value
}

function normalizeNumber(value) {
  if (value === '' || value === null || value === undefined) {
    return ''
  }
  const numberValue = Number(value)
  return !Number.isFinite(numberValue) ? '' : numberValue
}

function normalizeDate(value) {
  if (!value) {
    return ''
  }
  const normalized = String(value).replace(/\//g, '-').replace('T', ' ').slice(0, 10)
  if (!normalized || normalized.startsWith('0001-') || normalized.startsWith('1900-')) {
    return ''
  }
  return normalized
}

function formatDisplay(key, value) {
  if (!hasValue(value)) {
    return '-'
  }
  const code = Number(value)
  const emptyIfNonPositive = ['employeeType', 'politicalStatusId', 'probationMonths', 'gender', 'maritalStatus', 'fertilityStatus', 'educationType', 'educationLevel', 'contractType']
  if (emptyIfNonPositive.includes(key) && Number.isFinite(code) && code <= 0) {
    return '-'
  }
  const options = {
    gender: { 1: '男', 2: '女' },
    maritalStatus: { 1: '未婚', 2: '已婚', 3: '离异', 4: '丧偶' },
    fertilityStatus: { 1: '未育', 2: '已育' },
    isSecondChild: { 0: '否', 1: '是' },
    hasChildren: { 0: '否', 1: '是' },
    employeeType: { 1: '正式', 2: '实习', 3: '外包', 4: '劳务派遣' },
    politicalStatusId: {
      1: '党员', 2: '预备党员', 3: '民主党派', 4: '团员', 5: '群众', 6: '其他',
    },
    educationType: { 1: '全日制', 2: '非全日制', 3: '自考', 4: '成教', 5: '网络教育' },
    educationLevel: Object.fromEntries(educationLevelOptions.map(({ value, label }) => [value, label])),
  }
  if (options[key]) {
    if (!Number.isFinite(code)) return '-'
    return options[key][code] ?? '-'
  }
  // 职等 / 岗位序列 / 招聘渠道 / 紧急联系人关系：中文选项值
  if (['jobGrade', 'positionSeries', 'recruitmentChannel', 'emergencyContactRelation'].includes(key)) {
    return String(value).trim() || '-'
  }
  if (dateFields.has(key)) {
    // *Date 只展示年月日；*Time 保留时分秒
    const raw = String(value).replace('T', ' ')
    const text = /Date$/.test(key) ? raw.slice(0, 10) : raw.slice(0, 19)
    return text.startsWith('0001-') || text.startsWith('1900-') ? '-' : text
  }
  return String(value)
}

const hrInfoFields = [
  ['workCode', '工号'],
  ['employeeType', '员工类型'],
  ['jobGrade', '职等'],
  ['positionSeries', '岗位序列'],
  ['officeLocation', '办公地点'],
  ['expectedHireDate', '预计入职日期'],
  ['recruitmentChannel', '招聘渠道'],
  ['probationMonths', '试用期（月）'],
]

function formatTime(value) {
  return new Intl.DateTimeFormat('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(value)
}

function applyIdCardInfo(value) {
  const idCardNumber = String(value || '').trim().toUpperCase()
  if (!/^\d{17}[\dX]$/.test(idCardNumber)) {
    return
  }

  const birthday = `${idCardNumber.slice(6, 10)}-${idCardNumber.slice(10, 12)}-${idCardNumber.slice(12, 14)}`
  const birthdayDate = new Date(`${birthday}T00:00:00`)
  if (Number.isNaN(birthdayDate.getTime()) || birthdayDate.getFullYear() !== Number(idCardNumber.slice(6, 10)) || birthdayDate.getMonth() + 1 !== Number(idCardNumber.slice(10, 12)) || birthdayDate.getDate() !== Number(idCardNumber.slice(12, 14)) || birthdayDate > new Date()) {
    return
  }

  form.birthday = birthday
  form.gender = Number(idCardNumber.slice(16, 17)) % 2 === 1 ? 1 : 2
}

function randomString(length = 32) {
  const chars = 'ABCDEFGHJKMNPQRSTWXYZabcdefhijkmnprstwxyz2345678'
  let value = ''
  for (let index = 0; index < length; index += 1) {
    value += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return value
}

function getSuffix(filename) {
  const index = filename.lastIndexOf('.')
  return index === -1 ? '' : filename.slice(index)
}

async function handleFileChange(field, event) {
  if (readonly.value || actionLoading.value || uploadState[field]) return
  const files = Array.from(event.target.files || [])
  event.target.value = ''
  if (!files.length) {
    return
  }

  uploadState[field] = true

  try {
    const urls = []
    for (const file of files) {
      urls.push(await uploadFile(file))
    }
    form[field] = [...getUploadUrls(form[field]), ...urls].join(',')
  } catch (error) {
    window.alert(error.message || '上传失败，请稍后重试')
  } finally {
    uploadState[field] = false
  }
}

async function uploadFile(file) {
  const signature = await getUploadSignature(uploadDir)
  const { host, signature: ossSignature, accessKeyId, policy, dir } = signature || {}

  if (!host || !ossSignature || !accessKeyId || !policy || !dir) {
    throw new Error('上传签名异常')
  }

  const fileName = `${randomString()}${getSuffix(file.name)}`
  const objectKey = `${dir}/${fileName}`

  const formData = new FormData()
  formData.append('key', objectKey)
  formData.append('OSSAccessKeyId', accessKeyId)
  formData.append('policy', policy)
  formData.append('Signature', ossSignature)
  formData.append('file', file)
  formData.append('success_action_status', '200')

  const response = await fetch(host, {
    method: 'POST',
    body: formData,
  })

  if (!response.ok) {
    throw new Error('文件上传失败')
  }

  return `https://img.tanjiu.cn/${objectKey}`
}

function clearUpload(field) {
  if (readonly.value || actionLoading.value || uploadState[field]) return
  form[field] = ''
}

function isImageUrl(value) {
  return /\.(png|jpe?g|webp|gif|bmp|svg)(\?.*)?$/i.test(String(value || ''))
}

function getUploadUrls(value) {
  return String(value || '').split(',').map((item) => item.trim()).filter(Boolean)
}
</script>

<template>
  <main class="page-shell" :class="{ 'is-readonly': readonly }">
    <header v-if="isMobile" class="page-header">
      <div>
        <p class="eyebrow">入职填表</p>
        <h1>花名册信息</h1>
      </div>
      <div class="progress" aria-label="主要资料完成度">
        <span>{{ completion }}%</span>
      </div>
    </header>

    <section v-if="!isMobile" class="state-panel error-state">
      请在手机端打开此页面
    </section>
    <section v-else-if="loading" class="state-panel">正在加载入职资料...</section>
    <section v-else-if="errorMessage" class="state-panel error-state">
      {{ errorMessage }}
    </section>

    <form v-else-if="isMobile" class="roster-form" @submit.prevent="handleSubmit">
      <section class="form-section">
        <h2>入职审核进度</h2>
        <div class="readonly-grid">
          <div class="readonly-item">
            <span>入职状态</span>
            <strong>{{ statusLabel }}</strong>
          </div>
          <div v-if="form.rejectReason" class="readonly-item">
            <span>驳回原因</span>
            <strong>{{ form.rejectReason }}</strong>
          </div>
          <div v-if="form.cancelReason" class="readonly-item">
            <span>取消原因</span>
            <strong>{{ form.cancelReason }}</strong>
          </div>
          <template v-for="[key, label] in workflowFields" :key="key">
            <div v-if="hasValue(form[key])" class="readonly-item">
              <span>{{ label }}</span>
              <strong>{{ formatDisplay(key, form[key]) }}</strong>
            </div>
          </template>
        </div>
      </section>

      <fieldset class="form-fields" :disabled="Boolean(actionLoading) || readonly">
        <section class="form-section">
          <h2>基础资料</h2>
          <div class="readonly-grid">
            <div v-for="[key, label] in readonlyFields" :key="key" class="readonly-item">
              <span>{{ label }}</span>
              <strong>{{ formatDisplay(key, form[key]) }}</strong>
            </div>
          </div>
          <label>
            <span>邮箱</span>
            <strong class="static-value">{{ formatDisplay('email', form.email) }}</strong>
          </label>
        </section>

        <section class="form-section">
          <h2>身份信息</h2>
          <label class="required-text-field">
            <span>身份证姓名</span>
            <strong v-if="readonly" class="static-value">{{ formatDisplay('idCardName', form.idCardName) }}</strong>
            <input v-else v-model.trim="form.idCardName" type="text" placeholder="请输入身份证姓名" />
          </label>
          <label class="required-text-field">
            <span>身份证号</span>
            <strong v-if="readonly" class="static-value">{{ formatDisplay('idCardNumber', form.idCardNumber) }}</strong>
            <input v-else v-model.trim="form.idCardNumber" type="text" @change="applyIdCardInfo(form.idCardNumber)" placeholder="请输入身份证号" />
          </label>
          <label>
            <span>出生日期</span>
            <strong v-if="readonly" class="static-value">{{ formatDisplay('birthday', form.birthday) }}</strong>
            <input v-else v-model="form.birthday" type="date" />
          </label>
          <label>
            <span>性别</span>
            <strong class="static-value">{{ formatDisplay('gender', form.gender) }}</strong>
            <small v-if="!readonly" class="field-tip">性别根据身份证号自动带出，不可手动修改</small>
          </label>
          <label>
            <span>民族</span>
            <strong v-if="readonly" class="static-value">{{ formatDisplay('nation', form.nation) }}</strong>
            <select v-else v-model="form.nation">
              <option value="">请选择</option>
              <option v-for="nation in nationOptions" :key="nation" :value="nation">{{ nation }}</option>
            </select>
          </label>
          <label>
            <span>籍贯</span>
            <strong v-if="readonly" class="static-value">{{ formatDisplay('nativePlace', form.nativePlace) }}</strong>
            <div v-else class="area-selects address-area-selects">
              <select v-model="areaSelections.nativePlaceProvinceId" @change="handleAreaProvinceChange('nativePlace')">
                <option value="">请选择省</option>
                <option v-for="item in areaOptions.provinces" :key="item.id" :value="item.id">{{ item.name }}</option>
              </select>
              <select v-model="areaSelections.nativePlaceCityId" :disabled="!areaSelections.nativePlaceProvinceId" @change="handleAreaCityChange('nativePlace')">
                <option value="">请选择市</option>
                <option v-for="item in areaOptions.nativePlaceCities" :key="item.id" :value="item.id">{{ item.name }}</option>
              </select>
              <select v-model="areaSelections.nativePlaceDistrictId" :disabled="!areaSelections.nativePlaceCityId" @change="updateNativePlace">
                <option value="">请选择区/县</option>
                <option v-for="item in areaOptions.nativePlaceDistricts" :key="item.id" :value="item.id">{{ item.name }}</option>
              </select>
            </div>
          </label>
          <label>
            <span>户籍类型</span>
            <strong v-if="readonly" class="static-value">{{ formatDisplay('householdType', form.householdType) }}</strong>
            <select v-else v-model="form.householdType">
              <option value="">请选择</option>
              <option v-for="type in householdTypeOptions" :key="type" :value="type">{{ type }}</option>
            </select>
          </label>
          <label class="full-row">
            <span>身份证地址</span>
            <strong v-if="readonly" class="static-value">{{ formatDisplay('idCardAddress', form.idCardAddress) }}</strong>
            <textarea v-else v-model.trim="form.idCardAddress" rows="3" placeholder="请输入身份证地址" @input="form.idCardAddress = sanitizeAddressText(form.idCardAddress)"></textarea>
          </label>
          <label class="full-row">
            <span>现居住地址</span>
            <strong v-if="readonly" class="static-value">{{ formatDisplay('currentAddress', form.currentAddress) }}</strong>
            <div v-else class="area-selects address-area-selects">
              <select v-model="areaSelections.currentAddressProvinceId" @change="handleAreaProvinceChange('currentAddress')">
                <option value="">请选择省</option>
                <option v-for="item in areaOptions.provinces" :key="item.id" :value="item.id">{{ item.name }}</option>
              </select>
              <select v-model="areaSelections.currentAddressCityId" :disabled="!areaSelections.currentAddressProvinceId" @change="handleAreaCityChange('currentAddress')">
                <option value="">请选择市</option>
                <option v-for="item in areaOptions.currentAddressCities" :key="item.id" :value="item.id">{{ item.name }}</option>
              </select>
              <select v-model="areaSelections.currentAddressDistrictId" :disabled="!areaSelections.currentAddressCityId" @change="updateCurrentAddress">
                <option value="">请选择区/县</option>
                <option v-for="item in areaOptions.currentAddressDistricts" :key="item.id" :value="item.id">{{ item.name }}</option>
              </select>
            </div>
            <textarea v-if="!readonly" v-model.trim="currentAddressDetail" rows="3" placeholder="请填写详细地址" @input="currentAddressDetail = sanitizeAddressText(currentAddressDetail); updateCurrentAddress()"></textarea>
          </label>
          <label>
            <span>身份证有效期</span>
            <strong v-if="readonly" class="static-value">{{ formatDisplay('idCardValidDate', form.idCardValidDate) }}</strong>
            <input v-else v-model="form.idCardValidDate" type="date" />
          </label>
          <label>
            <span>婚姻状况</span>
            <strong v-if="readonly" class="static-value">{{ formatDisplay('maritalStatus', form.maritalStatus) }}</strong>
            <select v-else v-model.number="form.maritalStatus">
              <option value="">请选择</option>
              <option :value="1">未婚</option>
              <option :value="2">已婚</option>
              <option :value="3">离异</option>
              <option :value="4">丧偶</option>
            </select>
          </label>
        </section>

        <section class="form-section">
          <h2>学历与经历</h2>
          <label>
            <span>学历</span>
            <strong v-if="readonly" class="static-value">{{ formatDisplay('educationLevel', form.educationLevel) }}</strong>
            <select v-else v-model.number="form.educationLevel">
              <option value="">请选择</option>
              <option v-for="option in educationLevelOptions" :key="option.value" :value="option.value">
                {{ option.label }}
              </option>
            </select>
          </label>
          <label>
            <span>毕业学校</span>
            <strong v-if="readonly" class="static-value">{{ formatDisplay('graduateSchool', form.graduateSchool) }}</strong>
            <input v-else v-model.trim="form.graduateSchool" type="text" placeholder="请输入毕业学校" />
          </label>
          <label>
            <span>专业</span>
            <strong v-if="readonly" class="static-value">{{ formatDisplay('studiedMajor', form.studiedMajor) }}</strong>
            <input v-else v-model.trim="form.studiedMajor" type="text" placeholder="请输入专业" />
          </label>
          <label>
            <span>毕业日期</span>
            <strong v-if="readonly" class="static-value">{{ formatDisplay('graduationDate', form.graduationDate) }}</strong>
            <input v-else v-model="form.graduationDate" type="date" />
          </label>
          <label>
            <span>首次工作日期</span>
            <strong v-if="readonly" class="static-value">{{ formatDisplay('firstJobDate', form.firstJobDate) }}</strong>
            <input v-else v-model="form.firstJobDate" type="date" />
          </label>
        </section>

        <section class="form-section">
          <h2>紧急联系人</h2>
          <label>
            <span>联系人</span>
            <strong v-if="readonly" class="static-value">{{ formatDisplay('emergencyContactName', form.emergencyContactName) }}</strong>
            <input v-else v-model.trim="form.emergencyContactName" type="text" placeholder="请输入联系人姓名" />
          </label>
          <label>
            <span>联系电话</span>
            <strong v-if="readonly" class="static-value">{{ formatDisplay('emergencyContactPhone', form.emergencyContactPhone) }}</strong>
            <input v-else v-model.trim="form.emergencyContactPhone" type="tel" inputmode="tel" placeholder="请输入联系电话" />
          </label>
          <label>
            <span>关系</span>
            <strong v-if="readonly" class="static-value">{{ formatDisplay('emergencyContactRelation', form.emergencyContactRelation) }}</strong>
            <select v-else v-model="form.emergencyContactRelation">
              <option value="">请选择</option>
              <option v-for="item in emergencyRelationOptions" :key="item" :value="item">{{ item }}</option>
            </select>
          </label>
        </section>

        <section class="form-section">
          <h2>银行卡信息</h2>
          <label>
            <span>开户行</span>
            <strong v-if="readonly" class="static-value">{{ formatDisplay('bankName', form.bankName) }}</strong>
            <input
              v-else
              v-model.trim="form.bankName"
              type="text"
              list="bank-name-options"
              placeholder="请选择或搜索开户行"
            />
          </label>
          <label>
            <span>开户城市</span>
            <strong v-if="readonly" class="static-value">{{ formatDisplay('bankAccountCity', form.bankAccountCity) }}</strong>
            <div v-else class="area-selects">
              <select v-model="areaSelections.bankProvinceId" @change="handleAreaProvinceChange('bank')">
                <option value="">请选择省</option>
                <option v-for="item in areaOptions.provinces" :key="item.id" :value="item.id">{{ item.name }}</option>
              </select>
              <select v-model="areaSelections.bankCityId" :disabled="!areaSelections.bankProvinceId" @change="handleAreaCityChange('bank')">
                <option value="">请选择市</option>
                <option v-for="item in areaOptions.bankCities" :key="item.id" :value="item.id">{{ item.name }}</option>
              </select>
            </div>
          </label>
          <label>
            <span>支行名称</span>
            <strong v-if="readonly" class="static-value">{{ formatDisplay('bankBranchName', form.bankBranchName) }}</strong>
            <input v-else v-model.trim="form.bankBranchName" type="text" placeholder="请输入支行名称" />
          </label>
          <label>
            <span>银行卡号</span>
            <strong v-if="readonly" class="static-value">{{ formatDisplay('bankAccountNumber', form.bankAccountNumber) }}</strong>
            <input v-else v-model.trim="form.bankAccountNumber" type="text" inputmode="numeric" placeholder="请输入银行卡号" />
          </label>
        </section>

        <section class="form-section">
          <h2>银行卡二</h2>
          <label>
            <span>开户行</span>
            <strong v-if="readonly" class="static-value">{{ formatDisplay('bank2Name', form.bank2Name) }}</strong>
            <input
              v-else
              v-model.trim="form.bank2Name"
              type="text"
              list="bank-name-options"
              placeholder="请选择或搜索开户行"
            />
          </label>
          <label>
            <span>开户城市</span>
            <strong v-if="readonly" class="static-value">{{ formatDisplay('bank2AccountCity', form.bank2AccountCity) }}</strong>
            <div v-else class="area-selects">
              <select v-model="areaSelections.bank2ProvinceId" @change="handleAreaProvinceChange('bank2')">
                <option value="">请选择省</option>
                <option v-for="item in areaOptions.provinces" :key="item.id" :value="item.id">{{ item.name }}</option>
              </select>
              <select v-model="areaSelections.bank2CityId" :disabled="!areaSelections.bank2ProvinceId" @change="handleAreaCityChange('bank2')">
                <option value="">请选择市</option>
                <option v-for="item in areaOptions.bank2Cities" :key="item.id" :value="item.id">{{ item.name }}</option>
              </select>
            </div>
          </label>
          <label>
            <span>支行名称</span>
            <strong v-if="readonly" class="static-value">{{ formatDisplay('bank2BranchName', form.bank2BranchName) }}</strong>
            <input v-else v-model.trim="form.bank2BranchName" type="text" placeholder="请输入支行名称" />
          </label>
          <label>
            <span>银行卡号</span>
            <strong v-if="readonly" class="static-value">{{ formatDisplay('bank2AccountNumber', form.bank2AccountNumber) }}</strong>
            <input v-else v-model.trim="form.bank2AccountNumber" type="text" inputmode="numeric" placeholder="请输入银行卡号" />
          </label>
        </section>
        <datalist id="bank-name-options">
          <option v-for="name in bankNameOptions" :key="name" :value="name" />
        </datalist>

        <section class="form-section">
          <h2>补充个人信息</h2>
          <label>
            <span>政治面貌</span>
            <strong v-if="readonly" class="static-value">{{ formatDisplay('politicalStatusId', form.politicalStatusId) }}</strong>
            <select v-else v-model.number="form.politicalStatusId">
              <option value="">请选择</option>
              <option v-for="item in politicalStatusOptions" :key="item.value" :value="item.value">{{ item.label }}</option>
            </select>
          </label>
          <label>
            <span>是否有子女</span>
            <strong v-if="readonly" class="static-value">{{ formatDisplay('hasChildren', form.hasChildren) }}</strong>
            <select v-else v-model.number="form.hasChildren">
              <option value="">请选择</option>
              <option :value="0">否</option>
              <option :value="1">是</option>
            </select>
          </label>
        </section>

        <section class="form-section">
          <h2>职业背景</h2>
          <label>
            <span>上一家公司</span>
            <strong v-if="readonly" class="static-value">{{ formatDisplay('previousEmployer', form.previousEmployer) }}</strong>
            <input v-else v-model.trim="form.previousEmployer" type="text" />
          </label>
          <label>
            <span>主要行业背景</span>
            <strong v-if="readonly" class="static-value">{{ formatDisplay('primaryIndustryBackground', form.primaryIndustryBackground) }}</strong>
            <select v-else v-model="form.primaryIndustryBackground">
              <option value="">请选择</option>
              <option v-for="item in industryBackgroundOptions" :key="item" :value="item">{{ item }}</option>
            </select>
          </label>
          <label>
            <span>次要行业背景</span>
            <strong v-if="readonly" class="static-value">{{ formatDisplay('secondaryIndustryBackground', form.secondaryIndustryBackground) }}</strong>
            <select v-else v-model="form.secondaryIndustryBackground">
              <option value="">请选择</option>
              <option v-for="item in industryBackgroundOptions" :key="item" :value="item">{{ item }}</option>
            </select>
          </label>
        </section>

        <!-- <section class="form-section">
          <h2>入职信息</h2>
          <label>
            <span>社保缴纳地</span>
            <strong v-if="readonly" class="static-value">{{ formatDisplay('socialSecurityLocation', form.socialSecurityLocation) }}</strong>
            <div v-else class="area-selects">
              <select v-model="areaSelections.socialSecurityProvinceId" @change="handleAreaProvinceChange('socialSecurity')">
                <option value="">请选择省</option>
                <option v-for="item in areaOptions.provinces" :key="item.id" :value="item.id">{{ item.name }}</option>
              </select>
              <select v-model="areaSelections.socialSecurityCityId" :disabled="!areaSelections.socialSecurityProvinceId" @change="handleAreaCityChange('socialSecurity')">
                <option value="">请选择市</option>
                <option v-for="item in areaOptions.socialSecurityCities" :key="item.id" :value="item.id">{{ item.name }}</option>
              </select>
            </div>
          </label>
        </section> -->

        <!-- <section class="form-section">
          <h2>任职信息（人事维护，仅查看）</h2>
          <div class="readonly-grid">
            <div v-for="[key, label] in hrInfoFields" :key="key" class="readonly-item">
              <span>{{ label }}</span>
              <strong>{{ formatDisplay(key, form[key]) }}</strong>
            </div>
          </div>
        </section> -->

        <section class="form-section">
          <h2>附件与备注</h2>
          <div v-for="[field, label, accept] in uploadFields" :key="field" class="upload-field">
            <span>{{ label }}</span>
            <div v-if="!readonly" class="upload-control">
              <input
                :id="`upload-${field}`"
                class="file-input"
                type="file"
                :accept="accept"
                :multiple="multiUploadFields.has(field)"
                :disabled="Boolean(uploadState[field])"
                @change="handleFileChange(field, $event)"
              />
              <label
                class="upload-button"
                :class="{ disabled: Boolean(uploadState[field]) }"
                :for="uploadState[field] ? undefined : `upload-${field}`"
              >
                {{ uploadState[field] ? '上传中...' : multiUploadFields.has(field) && form[field] ? '继续上传' : form[field] ? '重新上传' : '选择文件' }}
              </label>
              <button
                v-if="form[field]"
                class="clear-upload-button"
                type="button"
                :disabled="Boolean(uploadState[field])"
                @click="clearUpload(field)"
              >
                删除
              </button>
            </div>
            <div v-if="form[field]" class="upload-result">
              <template v-for="url in getUploadUrls(form[field])" :key="url">
                <img v-if="accept === 'image/*' || isImageUrl(url)" :src="url" :alt="label" />
                <a :href="url" target="_blank" rel="noreferrer">查看已上传附件</a>
              </template>
            </div>
            <strong v-else-if="readonly" class="static-value">未上传</strong>
          </div>
          <!-- <label class="full-row">
            <span>备注</span>
            <strong v-if="readonly" class="static-value">{{ formatDisplay('remarks', form.remarks) }}</strong>
            <textarea v-else v-model.trim="form.remarks" rows="4" placeholder="请输入补充说明"></textarea>
          </label> -->
        </section>

      </fieldset>

      <p v-if="readonly" class="save-tip">{{ readonlyTip }}</p>
      <p v-else-if="savedAt" class="save-tip">草稿已保存 {{ savedAt }}</p>

      <footer v-if="!readonly" class="action-bar">
        <button class="secondary-button" type="button" :disabled="Boolean(actionLoading) || isUploading || readonly" @click="handleSaveDraft()">
          {{ actionLoading === 'save' ? '保存中...' : '保存草稿' }}
        </button>
        <button class="primary-button" type="submit" :disabled="Boolean(actionLoading) || isUploading || readonly">
          {{ readonly ? statusLabel : actionLoading === 'submit' ? '提交中...' : '提交审核' }}
        </button>
      </footer>
    </form>
  </main>
</template>

<style scoped lang="scss">
$app-bg: #f5f7fa;
$panel-bg: #ffffff;
$text-primary: #1f2933;
$text-secondary: #52616b;
$border-subtle: #e4e7eb;
$brand: #2f6f6d;
$brand-soft: #d6eee9;
$danger: #b42318;
$page-gutter: 32px;
$section-gap: 24px;
$section-padding: 32px;
$control-height: 88px;
$action-bar-height: 144px;

.page-shell {
  width: 100%;
  max-width: 750px;
  box-sizing: border-box;
  min-height: 100vh;
  min-height: 100dvh;
  margin: 0 auto;
  padding: max(36px, env(safe-area-inset-top)) $page-gutter
    calc($action-bar-height + 40px + env(safe-area-inset-bottom));
  background: $app-bg;
}

.page-shell.is-readonly {
  padding-bottom: calc(40px + env(safe-area-inset-bottom));
}

.static-value {
  color: $text-primary;
  font-size: 32px;
  font-weight: 500;
  line-height: 1.5;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.field-tip {
  display: block;
  margin-top: 8px;
  color: $text-secondary;
  font-size: 24px;
  line-height: 1.4;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 32px;
  min-width: 0;
  padding: 20px 0 36px;
}

.eyebrow {
  margin: 0 0 12px;
  color: $brand;
  font-size: 26px;
  font-weight: 700;
  letter-spacing: 0;
}

h1,
h2,
p {
  margin-top: 0;
}

h1 {
  margin-bottom: 0;
  overflow-wrap: anywhere;
  color: $text-primary;
  font-size: 56px;
  line-height: 1.2;
}

h2 {
  margin-bottom: 28px;
  color: #334155;
  font-size: 32px;
  line-height: 1.35;
}

.progress {
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  width: 112px;
  height: 112px;
  border: 12px solid $brand-soft;
  border-top-color: $brand;
  border-radius: 50%;
  color: $brand;
  background: $panel-bg;
  font-size: 26px;
  font-weight: 800;
}

.state-panel {
  padding: $section-padding;
  border: 1px solid $border-subtle;
  border-radius: 16px;
  background: $panel-bg;
  color: $text-secondary;
  font-size: 30px;
  line-height: 1.5;
}

.error-state {
  color: $danger;
}

.form-fields {
  display: grid;
  gap: $section-gap;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.roster-form {
  display: grid;
  gap: $section-gap;
}

.form-section {
  display: grid;
  gap: $section-gap;
  min-width: 0;
  padding: $section-padding;
  border: 1px solid $border-subtle;
  border-radius: 16px;
  background: $panel-bg;
}

.readonly-grid {
  display: grid;
  gap: 20px;
}

.readonly-item {
  display: grid;
  gap: 8px;
  min-width: 0;
  padding-bottom: 20px;
  border-bottom: 1px solid $border-subtle;

  &:last-child {
    padding-bottom: 0;
    border-bottom: 0;
  }

  span {
    color: $text-secondary;
    font-size: 26px;
    line-height: 1.3;
  }

  strong {
    color: $text-primary;
    font-size: 32px;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }
}

label {
  display: grid;
  gap: 14px;
  min-width: 0;

  span {
    color: $text-secondary;
    font-size: 28px;
    line-height: 1.3;
  }
}

label:has(select) > span:first-child::before,
label:has(input) > span:first-child::before,
label:has(textarea) > span:first-child::before,
.upload-field > span::before {
  content: '*';
  margin-right: 6px;
  color: $danger;
  font-weight: 700;
}

.full-row {
  grid-column: 1 / -1;
}

input,
select,
textarea {
  width: 100%;
  min-width: 0;
  min-height: $control-height;
  border: 1px solid #d9e2ec;
  border-radius: 16px;
  outline: none;
  background: $panel-bg;
  color: $text-primary;
  font-size: 32px;
  transition:
    border-color 0.18s ease,
    box-shadow 0.18s ease;

  &:focus {
    border-color: $brand;
    box-shadow: 0 0 0 6px rgba(47, 111, 109, 0.14);
  }

  &::placeholder {
    color: #9aa6b2;
  }
}

.field-error input,
.field-error select,
.field-error textarea {
  border-color: $danger;
  box-shadow: 0 0 0 4px rgba(180, 35, 24, 0.12);
}

.field-error .upload-button {
  border-color: $danger;
  color: $danger;
}

input,
select {
  padding: 0 24px;
}

.area-selects {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.address-area-selects {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

select:disabled {
  color: #9aa6b2;
  background: #f5f7fa;
}

textarea {
  resize: vertical;
  padding: 24px;
  line-height: 1.5;
}

.upload-field {
  display: grid;
  gap: 14px;
  min-width: 0;

  > span {
    color: $text-secondary;
    font-size: 28px;
    line-height: 1.3;
  }
}

.upload-control {
  display: flex;
  align-items: center;
  gap: 16px;
  min-width: 0;
}

.file-input {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  border: 0;
  opacity: 0;
  pointer-events: none;
}

.upload-button,
.clear-upload-button {
  display: inline-grid;
  place-items: center;
  min-height: 80px;
  padding: 0 28px;
  border-radius: 16px;
  font-size: 28px;
  font-weight: 700;
}

.upload-button {
  flex: 1;
  color: #ffffff;
  background: $brand;

  &.disabled {
    cursor: not-allowed;
    opacity: 0.55;
  }
}

.clear-upload-button {
  flex: 0 0 auto;
  color: #334155;
  background: #eef2f6;
}

.upload-result {
  display: grid;
  gap: 12px;
  min-width: 0;
  padding: 16px;
  border-radius: 16px;
  background: #f8fafc;

  img {
    width: 160px;
    height: 160px;
    border-radius: 12px;
    object-fit: cover;
  }

  a {
    color: $brand;
    font-size: 24px;
    line-height: 1.4;
    overflow-wrap: anywhere;
    text-decoration: none;
  }
}

.save-tip {
  margin: 0 0 16px;
  color: $brand;
  font-size: 28px;
  text-align: center;
}

.action-bar {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  display: grid;
  grid-template-columns: 1fr 2fr;
  gap: 20px;
  width: 100%;
  max-width: 750px;
  min-height: $action-bar-height;
  margin: 0 auto;
  padding: 24px $page-gutter calc(24px + env(safe-area-inset-bottom));
  border-top: 1px solid $border-subtle;
  background: rgba(255, 255, 255, 0.96);
  backdrop-filter: blur(20px);
}

.primary-button,
.secondary-button {
  min-height: 92px;
  border-radius: 16px;
  font-size: 32px;
  font-weight: 700;

  &:disabled {
    cursor: not-allowed;
    opacity: 0.55;
  }
}

.primary-button {
  color: #ffffff;
  background: $brand;
}

.secondary-button {
  color: #334155;
  background: #eef2f6;
}
</style>
