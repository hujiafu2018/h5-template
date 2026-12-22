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
      <header>
        <h1>{{ loggedIn ? '登录成功' : positions.length ? '选择岗位' : '欢迎登录' }}</h1>
        <p>{{ loggedIn ? '您已完成身份验证。' : positions.length ? '请选择本次登录使用的岗位' : '使用手机短信验证码登录' }}</p>
      </header>
      <form v-if="!loggedIn && positions.length" @submit.prevent="handleConfirmPosition">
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
      <form v-else-if="!loggedIn" @submit.prevent="handleLogin">
        <label for="phone">手机号</label>
        <div class="field">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="5" y="2" width="14" height="20" rx="3" />
            <path d="M11 18h2" />
          </svg>
          <input id="phone" v-model.trim="phone" type="tel" autocomplete="tel" maxlength="11" placeholder="请输入手机号" :disabled="loading || sending" />
        </div>
        <label for="captcha">短信验证码</label>
        <div class="field">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2 3.5 5.5V11Q4 18 12 22q8-4 8.5-11V5.5Z" />
            <path d="m8.5 11.5 2.5 2.4 4.6-4.8" />
          </svg>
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
  min-height: 100svh;
  background: linear-gradient(#e0efff, #fff 19rem);
  color: #152947;
  padding: clamp(1rem, 8vh, 5rem) 0 2rem;
}

.auth-card {
  max-width: 460px;
  margin: auto;
  padding: 0 clamp(1.25rem, 7vw, 2rem) 2.5rem;
}

header {
  margin: 0 clamp(-2rem, -7vw, -1.25rem) 1.5rem;
  padding: 3rem clamp(1.25rem, 7vw, 2rem) 3.5rem;
  background: url('./mountains.svg') right bottom / 100% auto no-repeat;
}

h1 {
  margin: 0;
  font-size: 2rem;
  line-height: 1.3;
  letter-spacing: .04em;
}

header p {
  margin: .65rem 0 0;
  font-size: .9375rem;
  color: #506581;
}

form > label {
  display: block;
  margin: 1.5rem 0 .625rem;
  font-size: .9375rem;
  font-weight: 600;
}

.field {
  display: flex;
  align-items: center;
  gap: .625rem;
  padding: 0 .875rem;
  height: 3.5rem;
  background: #f5f8fc;
  border: 1px solid #e4ebf4;
  border-radius: .875rem;
  color: #7386a0;

  &:focus-within {
    background: white;
    border-color: #397af5;
    color: #2465dc;
    box-shadow: 0 0 0 .2rem #387afd15;
  }

  svg {
    flex: none;
    width: 1.25rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.7;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  input {
    flex: 1;
    min-width: 0;
    padding: 0;
    height: 100%;
    background: transparent;
    color: #152947;
    border: none;
    outline: none;
    font-size: 1rem;

    &::placeholder {
      color: #8796aa;
      font-size: .9375rem;
    }
  }
}

.captcha-button {
  flex: none;
  padding: .75rem 0 .75rem .75rem;
  background: linear-gradient(#d6dfed, #d6dfed) left center / 1px 1.1rem no-repeat;
  color: #155fd6;
  font-weight: 500;
  font-size: .875rem;
}

.primary, .secondary {
  width: 100%;
  min-height: 3.25rem;
  border-radius: .875rem;
  font-weight: 600;
  letter-spacing: .04em;
}

.primary {
  margin-top: 2rem;
  background: linear-gradient(105deg, #2476eb, #305ce0);
  box-shadow: 0 .5rem 1.25rem #235fe533;
  color: white;

  &:active { filter: brightness(.92); }
}

.secondary {
  margin-top: .75rem;
  color: #526070;
  background: #f5f7fa;
}

button:disabled {
  opacity: .6;
  cursor: default;
}

.error, .notice {
  margin: .875rem 0 0;
  font-size: .875rem;
  overflow-wrap: anywhere;
}

.error { color: #b42318; }
.notice { color: #20764a; }

.position-list {
  display: grid;
  gap: .75rem;
  max-height: 45vh;
  overflow-y: auto;
}

.position-option {
  display: flex;
  align-items: center;
  gap: .875rem;
  padding: 1rem;
  border: 1px solid #dce4ef;
  border-radius: .875rem;
  overflow-wrap: anywhere;
  cursor: pointer;

  &.selected {
    border-color: #3875ed;
    background: #eff6ff;
  }

  input {
    flex: none;
    margin: 0;
    width: 1.125rem;
    height: 1.125rem;
    accent-color: #2465dc;
  }

  > span {
    display: grid;
    gap: .375rem;
    color: #526581;
    font-size: .875rem;
  }

  strong {
    font-size: 1rem;
    color: #152947;
  }
}

@media (min-width: 540px) {
  .auth-page {
    background: linear-gradient(125deg, #e2efff, #f6f9ff 55%, #e7f2ff);
  }

  .auth-card {
    background: linear-gradient(#e8f3ff, white 13rem);
    border-radius: 1.5rem;
    overflow: hidden;
    box-shadow: 0 1rem 4rem #1d508717;
  }
}
</style>
