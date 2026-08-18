<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import {
  getUploadSignature,
  queryOfferByToken,
  queryOnboardingByOfferId,
  saveOnboardingDraft,
  submitOnboarding,
} from '../api/offer'

const route = useRoute()

const loading = ref(false)
const actionLoading = ref('')
const errorMessage = ref('')
const savedAt = ref('')
const offer = ref(null)
const uploadDir = 'hrm/onboarding'

const form = reactive({
  age: '',
  approveTime: '',
  bank2AccountCity: '',
  bank2AccountImage: '',
  bank2AccountName: '',
  bank2AccountNumber: '',
  bank2BranchName: '',
  bank2Name: '',
  bankAccountCity: '',
  bankAccountImage: '',
  bankAccountName: '',
  bankAccountNumber: '',
  bankBranchName: '',
  bankName: '',
  birthday: '',
  cancelReason: '',
  cancelTime: '',
  companyId: '',
  contractDurationMonths: '',
  contractEndDate: '',
  contractType: '',
  createTime: '',
  createrId: '',
  currentAddress: '',
  currentContractEndDate: '',
  currentContractStartDate: '',
  degreeCertificate: '',
  deleted: false,
  departmentId: '',
  educationCertificate: '',
  educationLevel: '',
  email: '',
  emergencyContactName: '',
  emergencyContactPhone: '',
  emergencyContactRelation: '',
  employeePhone: '',
  employeePhoto: '',
  employeeType: '',
  expectedHireDate: '',
  firstJobDate: '',
  gender: '',
  graduateSchool: '',
  graduationDate: '',
  householdType: '',
  housingSituation: '',
  id: '',
  idCardAddress: '',
  idCardBackImage: '',
  idCardFrontImage: '',
  idCardName: '',
  idCardNumber: '',
  idCardValidDate: '',
  isSecondChild: '',
  jobLevel: '',
  laborContractDurationMonths: '',
  languageSkill: '',
  major: '',
  maritalStatus: '',
  name: '',
  nation: '',
  nativePlace: '',
  offerId: '',
  officeLocation: '',
  ownerId: '',
  ownerType: '',
  physicalExamReport: '',
  politicalStatusId: '',
  positionId: '',
  positionName: '',
  probationEndDate: '',
  probationMonths: '',
  recruitmentChannel: '',
  rejectReason: '',
  remarks: '',
  requiredEducation: '',
  rosteredTime: '',
  schoolExperience: '',
  socialSecurityLocation: '',
  status: '',
  studiedMajor: '',
  submitTime: '',
  taxCertificate: '',
  updateTime: '',
  updaterId: '',
  workCode: '',
  workExperienceYears: '',
})

const uploadState = reactive({})

const numberFields = new Set([
  'age',
  'companyId',
  'contractDurationMonths',
  'contractType',
  'departmentId',
  'educationLevel',
  'employeeType',
  'gender',
  'housingSituation',
  'id',
  'isSecondChild',
  'laborContractDurationMonths',
  'maritalStatus',
  'offerId',
  'ownerId',
  'ownerType',
  'politicalStatusId',
  'positionId',
  'probationMonths',
  'status',
  'workExperienceYears',
])

const dateFields = new Set([
  'approveTime',
  'birthday',
  'cancelTime',
  'contractEndDate',
  'createTime',
  'currentContractEndDate',
  'currentContractStartDate',
  'expectedHireDate',
  'firstJobDate',
  'graduationDate',
  'idCardValidDate',
  'probationEndDate',
  'rosteredTime',
  'submitTime',
  'updateTime',
])

const emptyZeroFields = new Set(['age', 'housingSituation'])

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

const housingSituationOptions = [
  { label: '自有住房', value: 1 },
  { label: '租房', value: 2 },
  { label: '宿舍', value: 3 },
  { label: '与家人同住', value: 4 },
  { label: '其他', value: 5 },
]

const educationLevelOptions = [
  { label: '初中及以下', value: 10 },
  { label: '高中/中专', value: 20 },
  { label: '大专', value: 30 },
  { label: '本科', value: 40 },
  { label: '硕士', value: 50 },
  { label: '博士', value: 60 },
]

const uploadFields = [
  ['employeePhoto', '员工照片', 'image/*'],
  ['idCardFrontImage', '身份证正面', 'image/*'],
  ['idCardBackImage', '身份证反面', 'image/*'],
  ['bankAccountImage', '银行卡照片', 'image/*'],
  ['bank2AccountImage', '备用银行卡照片', 'image/*'],
  ['educationCertificate', '学历证书', '*/*'],
  ['degreeCertificate', '学位证书', '*/*'],
  ['physicalExamReport', '体检报告', '*/*'],
  ['taxCertificate', '个税证明', '*/*'],
]

const readonlyFields = [
  ['name', '姓名'],
  ['employeePhone', '手机号'],
  ['email', '邮箱'],
  ['positionName', '岗位'],
  ['positionId', '岗位 ID'],
  ['expectedHireDate', '预计入职'],
]

const requiredFields = [
  ['idCardName', '身份证姓名'],
  ['idCardNumber', '身份证号'],
  ['birthday', '出生日期'],
  ['gender', '性别'],
  ['currentAddress', '现居住地址'],
  ['emergencyContactName', '紧急联系人'],
  ['emergencyContactPhone', '紧急联系人电话'],
  ['emergencyContactRelation', '紧急联系人关系'],
  ['bankName', '开户行'],
  ['bankAccountName', '银行卡户名'],
  ['bankAccountNumber', '银行卡号'],
]

const token = computed(() => {
  const queryToken = route.query.token
  return typeof queryToken === 'string' ? queryToken.trim() : ''
})

const routeOfferId = computed(() => {
  const value = route.query.offerId
  if (typeof value !== 'string' || !value.trim()) {
    return ''
  }
  return value.trim()
})

const currentOfferId = computed(() => form.offerId || offer.value?.id || routeOfferId.value)

const completion = computed(() => {
  const done = requiredFields.filter(([key]) => hasValue(form[key])).length
  return Math.round((done / requiredFields.length) * 100)
})

const missingFields = computed(() =>
  requiredFields.filter(([key]) => !hasValue(form[key])).map(([, label]) => label),
)

initialize()

watch(
  () => form.idCardNumber,
  (value) => {
    applyIdCardInfo(value)
  },
)

async function initialize() {
  loading.value = true
  errorMessage.value = ''

  try {
    if (token.value) {
      offer.value = await queryOfferByToken(token.value)
      applyOffer(offer.value)
    } else if (routeOfferId.value) {
      form.offerId = normalizeNumber(routeOfferId.value)
    } else {
      throw new Error('链接缺少 token 或 offerId')
    }

    if (currentOfferId.value) {
      const onboarding = await queryOnboardingByOfferId(currentOfferId.value)
      if (onboarding) {
        applyOnboarding(onboarding)
        applyOffer(offer.value)
      }
    }
  } catch (error) {
    errorMessage.value = error.message || '入职资料加载失败'
  } finally {
    loading.value = false
  }
}

function applyOffer(data) {
  if (!data) {
    return
  }

  form.offerId = normalizeNumber(data.id || data.offerId || form.offerId || routeOfferId.value)
  form.name = pickBestText(data.name, data.candidateName, data.employeeName, form.name)
  form.employeePhone = pickBestText(data.employeePhone, data.candidatePhone, data.phone, form.employeePhone)
  form.email = pickBestText(data.email, data.candidateEmail, form.email)
  form.positionId = normalizeNumber(data.positionId || form.positionId)
  form.positionName = pickBestText(data.positionName, data.position, form.positionName)
  form.expectedHireDate = normalizeDate(data.expectedOnboardDate || data.expectedHireDate || form.expectedHireDate)
}

function applyOnboarding(data) {
  Object.keys(form).forEach((key) => {
    if (data[key] === undefined || data[key] === null) {
      return
    }
    form[key] = normalizeFieldValue(key, data[key])
  })
}

function buildPayload() {
  const payload = {}

  Object.entries(form).forEach(([key, value]) => {
    if (value === '') {
      payload[key] = ''
      return
    }

    if (numberFields.has(key)) {
      payload[key] = normalizeNumber(value)
      return
    }

    payload[key] = value
  })

  payload.offerId = normalizeNumber(currentOfferId.value)
  payload.name = form.name
  payload.employeePhone = form.employeePhone
  payload.email = form.email

  return payload
}

async function handleSaveDraft(showSuccess = true) {
  if (!currentOfferId.value) {
    window.alert('缺少 offerId，无法保存')
    return false
  }

  actionLoading.value = 'save'

  try {
    const data = await saveOnboardingDraft(currentOfferId.value, buildPayload())
    if (data) {
      applyOnboarding(data)
      applyOffer(offer.value)
    }
    savedAt.value = formatTime(new Date())
    if (showSuccess) {
      window.alert('草稿已保存')
    }
    return true
  } catch (error) {
    window.alert(error.message || '保存草稿失败')
    return false
  } finally {
    actionLoading.value = ''
  }
}

async function handleSubmit() {
  if (missingFields.value.length) {
    window.alert(`请补充：${missingFields.value.join('、')}`)
    return
  }

  const saved = await handleSaveDraft(false)
  if (!saved) {
    return
  }

  actionLoading.value = 'submit'

  try {
    const data = await submitOnboarding(currentOfferId.value)
    if (data) {
      applyOnboarding(data)
      applyOffer(offer.value)
    }
    window.alert('已提交入职审核')
  } catch (error) {
    window.alert(error.message || '提交审核失败')
  } finally {
    actionLoading.value = ''
  }
}

function hasValue(value) {
  return value !== undefined && value !== null && String(value).trim() !== ''
}

function normalizeFieldValue(key, value) {
  if (emptyZeroFields.has(key) && Number(value) === 0) {
    return ''
  }
  if (numberFields.has(key)) {
    return normalizeNumber(value)
  }
  if (dateFields.has(key)) {
    return normalizeDate(value)
  }
  return value
}

function normalizeNumber(value) {
  if (value === '' || value === null || value === undefined) {
    return ''
  }
  const numberValue = Number(value)
  return Number.isNaN(numberValue) ? '' : numberValue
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

function pickBestText(...values) {
  return values
    .filter(hasValue)
    .map((value) => String(value).trim())
    .sort((current, next) => next.length - current.length)[0] || ''
}

function formatDisplay(key, value) {
  if (!hasValue(value)) {
    return '-'
  }
  if (dateFields.has(key)) {
    return String(value).replace('T', ' ').slice(0, 19)
  }
  return String(value)
}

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
  if (Number.isNaN(birthdayDate.getTime())) {
    return
  }

  form.birthday = birthday
  form.gender = Number(idCardNumber.slice(16, 17)) % 2 === 1 ? 1 : 2
  form.age = calculateAge(birthdayDate)
}

function calculateAge(birthdayDate) {
  const today = new Date()
  let age = today.getFullYear() - birthdayDate.getFullYear()
  const monthDiff = today.getMonth() - birthdayDate.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthdayDate.getDate())) {
    age -= 1
  }
  return age >= 0 ? age : ''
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
  const [file] = Array.from(event.target.files || [])
  event.target.value = ''
  if (!file) {
    return
  }

  uploadState[field] = true

  try {
    form[field] = await uploadFile(file)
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
  form[field] = ''
}

function isImageUrl(value) {
  return /\.(png|jpe?g|webp|gif|bmp|svg)(\?.*)?$/i.test(String(value || ''))
}
</script>

<template>
  <main class="page-shell">
    <header class="page-header">
      <div>
        <p class="eyebrow">入职填表</p>
        <h1>花名册信息</h1>
      </div>
      <div class="progress" aria-label="必填项完成度">
        <span>{{ completion }}%</span>
      </div>
    </header>

    <section v-if="loading" class="state-panel">正在加载入职资料...</section>
    <section v-else-if="errorMessage" class="state-panel error-state">
      {{ errorMessage }}
    </section>

    <form v-else class="roster-form" @submit.prevent="handleSubmit">
      <section class="form-section">
        <h2>基础资料</h2>
        <div class="readonly-grid">
          <div v-for="[key, label] in readonlyFields" :key="key" class="readonly-item">
            <span>{{ label }}</span>
            <strong>{{ formatDisplay(key, form[key]) }}</strong>
          </div>
        </div>
      </section>

      <section class="form-section">
        <h2>身份信息</h2>
        <label>
          <span>身份证姓名</span>
          <input v-model.trim="form.idCardName" type="text" placeholder="请输入身份证姓名" />
        </label>
        <label>
          <span>身份证号</span>
          <input v-model.trim="form.idCardNumber" type="text" placeholder="请输入身份证号" />
        </label>
        <label>
          <span>出生日期</span>
          <input v-model="form.birthday" type="date" />
        </label>
        <label>
          <span>年龄</span>
          <input v-model.number="form.age" type="number" min="0" inputmode="numeric" placeholder="请输入年龄" />
        </label>
        <label>
          <span>性别</span>
          <select v-model.number="form.gender">
            <option value="">请选择</option>
            <option :value="1">男</option>
            <option :value="2">女</option>
          </select>
        </label>
        <label>
          <span>民族</span>
          <select v-model="form.nation">
            <option value="">请选择</option>
            <option v-for="nation in nationOptions" :key="nation" :value="nation">{{ nation }}</option>
          </select>
        </label>
        <label>
          <span>籍贯</span>
          <input v-model.trim="form.nativePlace" type="text" placeholder="请输入籍贯" />
        </label>
        <label>
          <span>户籍类型</span>
          <select v-model="form.householdType">
            <option value="">请选择</option>
            <option v-for="type in householdTypeOptions" :key="type" :value="type">{{ type }}</option>
          </select>
        </label>
        <label class="full-row">
          <span>身份证地址</span>
          <textarea v-model.trim="form.idCardAddress" rows="3" placeholder="请输入身份证地址"></textarea>
        </label>
        <label class="full-row">
          <span>现居住地址</span>
          <textarea v-model.trim="form.currentAddress" rows="3" placeholder="请输入现居住地址"></textarea>
        </label>
        <label>
          <span>身份证有效期</span>
          <input v-model="form.idCardValidDate" type="date" />
        </label>
        <label>
          <span>婚姻状况</span>
          <select v-model.number="form.maritalStatus">
            <option value="">请选择</option>
            <option :value="1">未婚</option>
            <option :value="2">已婚</option>
            <option :value="3">离异</option>
            <option :value="4">丧偶</option>
          </select>
        </label>
        <label>
          <span>是否二孩</span>
          <select v-model.number="form.isSecondChild">
            <option value="">请选择</option>
            <option :value="0">否</option>
            <option :value="1">是</option>
          </select>
        </label>
        <label>
          <span>住房情况</span>
          <select v-model.number="form.housingSituation">
            <option value="">请选择</option>
            <option v-for="option in housingSituationOptions" :key="option.value" :value="option.value">
              {{ option.label }}
            </option>
          </select>
        </label>
      </section>

      <section class="form-section">
        <h2>学历与经历</h2>
        <label>
          <span>学历</span>
          <select v-model.number="form.educationLevel">
            <option value="">请选择</option>
            <option v-for="option in educationLevelOptions" :key="option.value" :value="option.value">
              {{ option.label }}
            </option>
          </select>
        </label>
        <label>
          <span>毕业学校</span>
          <input v-model.trim="form.graduateSchool" type="text" placeholder="请输入毕业学校" />
        </label>
        <label>
          <span>专业</span>
          <input v-model.trim="form.major" type="text" placeholder="请输入专业" />
        </label>
        <label>
          <span>毕业日期</span>
          <input v-model="form.graduationDate" type="date" />
        </label>
        <label>
          <span>首次工作日期</span>
          <input v-model="form.firstJobDate" type="date" />
        </label>
        <label>
          <span>工作年限</span>
          <input v-model.number="form.workExperienceYears" type="number" min="0" step="0.1" inputmode="decimal" placeholder="请输入工作年限" />
        </label>
        <label class="full-row">
          <span>语言能力</span>
          <textarea v-model.trim="form.languageSkill" rows="3" placeholder="请输入语言能力"></textarea>
        </label>
        <label class="full-row">
          <span>在校经历</span>
          <textarea v-model.trim="form.schoolExperience" rows="4" placeholder="请输入在校经历"></textarea>
        </label>
      </section>

      <section class="form-section">
        <h2>紧急联系人</h2>
        <label>
          <span>联系人</span>
          <input v-model.trim="form.emergencyContactName" type="text" placeholder="请输入联系人姓名" />
        </label>
        <label>
          <span>联系电话</span>
          <input v-model.trim="form.emergencyContactPhone" type="tel" inputmode="tel" placeholder="请输入联系电话" />
        </label>
        <label>
          <span>关系</span>
          <input v-model.trim="form.emergencyContactRelation" type="text" placeholder="请输入关系" />
        </label>
      </section>

      <section class="form-section">
        <h2>银行卡信息</h2>
        <label>
          <span>开户行</span>
          <input v-model.trim="form.bankName" type="text" placeholder="请输入开户行" />
        </label>
        <label>
          <span>开户城市</span>
          <input v-model.trim="form.bankAccountCity" type="text" placeholder="请输入开户城市" />
        </label>
        <label>
          <span>支行名称</span>
          <input v-model.trim="form.bankBranchName" type="text" placeholder="请输入支行名称" />
        </label>
        <label>
          <span>银行卡户名</span>
          <input v-model.trim="form.bankAccountName" type="text" placeholder="请输入银行卡户名" />
        </label>
        <label>
          <span>银行卡号</span>
          <input v-model.trim="form.bankAccountNumber" type="text" inputmode="numeric" placeholder="请输入银行卡号" />
        </label>
      </section>

      <section class="form-section">
        <h2>备用银行卡</h2>
        <label>
          <span>开户行</span>
          <input v-model.trim="form.bank2Name" type="text" placeholder="请输入开户行" />
        </label>
        <label>
          <span>开户城市</span>
          <input v-model.trim="form.bank2AccountCity" type="text" placeholder="请输入开户城市" />
        </label>
        <label>
          <span>支行名称</span>
          <input v-model.trim="form.bank2BranchName" type="text" placeholder="请输入支行名称" />
        </label>
        <label>
          <span>银行卡户名</span>
          <input v-model.trim="form.bank2AccountName" type="text" placeholder="请输入银行卡户名" />
        </label>
        <label>
          <span>银行卡号</span>
          <input v-model.trim="form.bank2AccountNumber" type="text" inputmode="numeric" placeholder="请输入银行卡号" />
        </label>
      </section>

      <section class="form-section">
        <h2>附件与备注</h2>
        <div v-for="[field, label, accept] in uploadFields" :key="field" class="upload-field">
          <span>{{ label }}</span>
          <div class="upload-control">
            <input
              :id="`upload-${field}`"
              class="file-input"
              type="file"
              :accept="accept"
              :disabled="Boolean(uploadState[field])"
              @change="handleFileChange(field, $event)"
            />
            <label
              class="upload-button"
              :class="{ disabled: Boolean(uploadState[field]) }"
              :for="uploadState[field] ? undefined : `upload-${field}`"
            >
              {{ uploadState[field] ? '上传中...' : form[field] ? '重新上传' : '选择文件' }}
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
            <img v-if="isImageUrl(form[field])" :src="form[field]" :alt="label" />
            <a :href="form[field]" target="_blank" rel="noreferrer">查看已上传附件</a>
          </div>
        </div>
        <label class="full-row">
          <span>备注</span>
          <textarea v-model.trim="form.remarks" rows="4" placeholder="请输入补充说明"></textarea>
        </label>
      </section>

      <p v-if="savedAt" class="save-tip">草稿已保存 {{ savedAt }}</p>

      <footer class="action-bar">
        <button class="secondary-button" type="button" :disabled="Boolean(actionLoading)" @click="handleSaveDraft()">
          {{ actionLoading === 'save' ? '保存中...' : '保存草稿' }}
        </button>
        <button class="primary-button" type="submit" :disabled="Boolean(actionLoading)">
          {{ actionLoading === 'submit' ? '提交中...' : '提交审核' }}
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
  min-height: 100vh;
  min-height: 100dvh;
  margin: 0 auto;
  padding: max(36px, env(safe-area-inset-top)) $page-gutter
    calc($action-bar-height + 40px + env(safe-area-inset-bottom));
  background: $app-bg;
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

input,
select {
  padding: 0 24px;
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
