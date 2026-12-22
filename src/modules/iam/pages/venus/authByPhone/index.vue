<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { setVenusToken } from '@/utils/venusAuth'
import { authByPhoneCaptcha, loginToPosition, sendPhoneCaptcha } from './service'

const TERMINAL_ID = 6
const PHONE_PATTERN = /^1\d{10}$/
const CAPTCHA_DURATION = 60

const route = useRoute()
const router = useRouter()
const phone = ref('')
const captcha = ref('')
const sending = ref(false)
const loading = ref(false)
const countdown = ref(0)
const error = ref('')
const notice = ref('')
const positions = ref([])
const selectedKey = ref('')
const tempAuthCode = ref('')
const loggedIn = ref(false)

let timer
let active = true

const selectedPosition = computed(() =>
  positions.value.find((position) => position.key === selectedKey.value),
)

function stopCountdown() {
  window.clearInterval(timer)
  countdown.value = 0
}

function startCountdown() {
  stopCountdown()
  countdown.value = CAPTCHA_DURATION
  timer = window.setInterval(() => {
    countdown.value -= 1
    if (countdown.value <= 0) stopCountdown()
  }, 1000)
}

function validatePhone() {
  if (PHONE_PATTERN.test(phone.value)) return true
  error.value = '请输入正确的手机号'
  return false
}

function getTargetTenantId() {
  const { targetTenantId, redirect } = route.query
  if (targetTenantId) return targetTenantId

  // 兼容旧的登录链接，租户参数可能只包含在回跳地址中。
  if (typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')) {
    return router.resolve(redirect).query.targetTenantId
  }
}

function normalizePositions(data, targetTenantId) {
  const options = new Map()
  for (const company of data?.companyRespList ?? []) {
    for (const inauguration of company.inaugurationRespList ?? []) {
      for (const business of inauguration.businessRespList ?? []) {
        const employeeId = Number(company.employeeId)
        const businessId = Number(business.businessId)
        if (!(employeeId > 0 && businessId > 0)) continue
        // 认证接口的业务线 businessId 对应租户 tenantId。
        if (targetTenantId && businessId !== Number(targetTenantId)) continue

        const inaugurationId = String(inauguration.id || '')
        const key = `${employeeId}-${businessId}-${inaugurationId}`
        options.set(key, {
          key,
          employeeId,
          businessId,
          inaugurationId,
          companyName: company.companyName,
          employeeName: company.name,
          organizationName: inauguration.organizationResp?.name || inauguration.partnerVo?.name,
          jobTitle: inauguration.jobTitle,
          businessName: business.businessName,
        })
      }
    }
  }
  return [...options.values()]
}

async function handleSendCaptcha() {
  if (sending.value || countdown.value || loading.value) return
  error.value = ''
  notice.value = ''
  if (!validatePhone()) return

  sending.value = true
  try {
    await sendPhoneCaptcha({ phone: phone.value, terminalId: TERMINAL_ID })
    if (!active) return
    startCountdown()
    notice.value = '验证码已发送'
  } catch (err) {
    error.value = err.message || '验证码发送失败'
  } finally {
    sending.value = false
  }
}

async function finishLogin(position) {
  const data = await loginToPosition({
    authTempCode: tempAuthCode.value,
    employeeId: position.employeeId,
    businessId: position.businessId,
    inaugurationId: position.inaugurationId,
  })
  if (!active) return
  if (!data?.token) throw new Error('未获取到登录凭证')

  setVenusToken(data.token)
  positions.value = []
  tempAuthCode.value = ''
  captcha.value = ''
  loggedIn.value = true
  notice.value = '登录成功'

  const redirect = route.query.redirect
  if (typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')) {
    await router.replace(redirect)
  }
}

async function handleLogin() {
  if (loading.value || sending.value) return
  error.value = ''
  notice.value = ''
  if (!validatePhone()) return
  if (!captcha.value.trim()) {
    error.value = '请输入手机验证码'
    return
  }

  loading.value = true
  try {
    const data = await authByPhoneCaptcha({
      phone: phone.value,
      phoneCaptcha: captcha.value,
      terminalId: TERMINAL_ID,
    })
    if (!active) return
    tempAuthCode.value = data?.tempAuthCode || ''
    if (!tempAuthCode.value) throw new Error('未获取到临时认证码')

    const targetTenantId = getTargetTenantId()
    const options = normalizePositions(data, targetTenantId)
    if (!options.length) {
      throw new Error(targetTenantId ? '当前手机号下暂无该租户的可登录岗位' : '当前手机号下暂无可登录岗位')
    }

    positions.value = options
    selectedKey.value = options[0].key
    if (options.length === 1) await finishLogin(options[0])
  } catch (err) {
    error.value = err.message || '登录失败，请稍后重试'
  } finally {
    loading.value = false
  }
}

async function handleConfirmPosition() {
  if (loading.value || !selectedPosition.value) return
  loading.value = true
  error.value = ''
  try {
    await finishLogin(selectedPosition.value)
  } catch (err) {
    error.value = err.message || '登录失败，请稍后重试'
  } finally {
    loading.value = false
  }
}

function cancelPosition() {
  positions.value = []
  tempAuthCode.value = ''
  captcha.value = ''
  error.value = ''
}

onBeforeUnmount(() => {
  active = false
  stopCountdown()
})
</script>

<template>
  <main class="auth-page">
    <section class="auth-card">
      <h1>{{ loggedIn ? '登录成功' : '手机验证码登录' }}</h1>
      <template v-if="loggedIn">
        <p class="description">您已完成身份验证。</p>
      </template>
      <form v-else-if="positions.length" @submit.prevent="handleConfirmPosition">
        <p class="description">请选择本次登录岗位</p>
        <div class="position-list">
          <label
            v-for="position in positions"
            :key="position.key"
            class="position-option"
            :class="{ selected: selectedKey === position.key }"
          >
            <input v-model="selectedKey" type="radio" :value="position.key" :disabled="loading" />
            <span>
              <strong>{{ position.businessName || '业务岗位' }}</strong>
              <span>{{ [position.companyName, position.organizationName, position.jobTitle].filter(Boolean).join(' / ') }}</span>
              <span>{{ position.employeeName }}</span>
            </span>
          </label>
        </div>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <button class="primary" :disabled="loading" type="submit">
          {{ loading ? '登录中…' : '确认登录' }}
        </button>
        <button class="secondary" :disabled="loading" type="button" @click="cancelPosition">返回</button>
      </form>
      <form v-else @submit.prevent="handleLogin">
        <p class="description">请输入手机号及短信验证码</p>
        <label for="phone">手机号</label>
        <input id="phone" v-model.trim="phone" type="tel" autocomplete="tel" maxlength="11" placeholder="请输入手机号" :disabled="loading || sending" />
        <label for="captcha">验证码</label>
        <div class="captcha-row">
          <input id="captcha" v-model.trim="captcha" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="请输入验证码" :disabled="loading" />
          <button class="captcha-button" type="button" :disabled="sending || countdown > 0 || loading" @click="handleSendCaptcha">
            {{ sending ? '发送中…' : countdown > 0 ? countdown + 's 后重发' : '获取验证码' }}
          </button>
        </div>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <p v-else-if="notice" class="notice" role="status">{{ notice }}</p>
        <button class="primary" type="submit" :disabled="loading || sending">
          {{ loading ? '登录中…' : '验证并登录' }}
        </button>
      </form>
    </section>
  </main>
</template>

<style scoped lang="scss">
.auth-page {
  min-height: 100vh;
  padding: 100px 32px 48px;
}

.auth-card {
  max-width: 560px;
  margin: 0 auto;
  padding: 48px 36px;
  border-radius: 24px;
  background: #fff;
  box-shadow: 0 12px 40px rgba(31, 41, 51, 0.06);
}

h1 {
  margin: 0 0 20px;
  font-size: 42px;
  line-height: 1.4;
}

.description {
  margin: 0 0 48px;
  color: #788391;
  font-size: 28px;
}

form > label {
  display: block;
  margin: 32px 0 16px;
  font-size: 28px;
  font-weight: 500;
}

input:not([type='radio']) {
  width: 100%;
  min-width: 0;
  height: 88px;
  padding: 0 24px;
  border: 1px solid #dce1e8;
  border-radius: 12px;
  color: inherit;
  background: #fff;
  font-size: 30px;
}

.captcha-row {
  display: flex;
  gap: 16px;
}

.captcha-button {
  flex-shrink: 0;
  padding: 0 18px;
  border-radius: 12px;
  background: #eef2ff;
  color: #315bcd;
  font-size: 26px;
}

.primary,
.secondary {
  width: 100%;
  min-height: 88px;
  margin-top: 36px;
  border-radius: 12px;
  font-size: 30px;
}

.primary {
  background: #315bcd;
  color: #fff;
}

.secondary {
  margin-top: 16px;
  color: #526070;
  background: #f5f7fa;
}

button:disabled {
  opacity: 0.55;
  cursor: default;
}

.error,
.notice {
  margin: 24px 0 0;
  font-size: 26px;
}

.error {
  color: #b42318;
}

.notice {
  color: #20764a;
}

.position-list {
  display: grid;
  gap: 20px;
  max-height: 50vh;
  overflow-y: auto;
}

.position-option {
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 24px;
  border: 1px solid #dce1e8;
  border-radius: 12px;
  font-size: 28px;
  overflow-wrap: anywhere;
}

.position-option.selected {
  border-color: #315bcd;
  background: #eef2ff;
}

.position-option > span {
  display: grid;
  gap: 10px;
}

.position-option > span > span {
  color: #526070;
  font-size: 26px;
}
</style>
