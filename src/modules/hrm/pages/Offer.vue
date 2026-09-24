<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { queryOnboardingByOfferId } from '../api/onboarding'
import { acceptOffer, queryOfferByToken, rejectOffer } from '../api/offer'

const route = useRoute()
const router = useRouter()

const loading = ref(false)
const actionLoading = ref('')
const errorMessage = ref('')
const offer = ref(null)

const token = computed(() => {
  const queryToken = route.query.token
  if (typeof queryToken === 'string' && queryToken.trim()) {
    return queryToken.trim()
  }
  return ''
})

const isDirectOnboarding = computed(() => route.query.entry === 'onboarding')

const statusMap = {
  0: '待接受',
  1: '已接受',
  2: '已拒绝',
  3: '已过期',
  4: '已撤回',
}

const offerStatus = computed(() => Number(offer.value?.status || 0))
const canDecide = computed(() => offerStatus.value === 0)
const canContinue = computed(() => offerStatus.value === 1)

initialize()

async function initialize() {
  if (!token.value) {
    errorMessage.value = '邀请链接缺少 token'
    return
  }

  // 无 Offer 直建：跳过确认页，直接进入填表
  if (isDirectOnboarding.value) {
    router.replace({
      path: '/hrm/roster/edit',
      query: {
        token: token.value,
        entry: 'onboarding',
      },
    })
    return
  }

  loading.value = true
  errorMessage.value = ''

  try {
    offer.value = await queryOfferByToken(token.value)
  } catch (error) {
    errorMessage.value = error.message || 'Offer 加载失败'
  } finally {
    loading.value = false
  }
}

function goToRoster(onboardingId) {
  const id = Number(onboardingId)
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new Error('未获取到入职单，请稍后重试')
  }
  router.push({
    path: '/hrm/roster/edit',
    query: {
      onboardingId: String(id),
      token: token.value,
    },
  })
}

async function handleAccept() {
  if (!offer.value?.id) {
    return
  }

  actionLoading.value = 'accept'

  try {
    const result = await acceptOffer(offer.value.id)
    goToRoster(result?.onboardingId)
  } catch (error) {
    window.alert(error.message || '同意 Offer 失败')
  } finally {
    actionLoading.value = ''
  }
}

async function handleContinue() {
  if (!offer.value?.id) {
    return
  }

  actionLoading.value = 'continue'

  try {
    const onboarding = await queryOnboardingByOfferId(offer.value.id)
    goToRoster(onboarding?.id || onboarding?.onboardingId)
  } catch (error) {
    window.alert(error.message || '进入填表失败')
  } finally {
    actionLoading.value = ''
  }
}

async function handleReject() {
  if (!offer.value?.id) {
    return
  }

  if (!window.confirm('确认拒绝该 Offer 吗？')) {
    return
  }

  actionLoading.value = 'reject'

  try {
    await rejectOffer(offer.value.id)
    offer.value = {
      ...offer.value,
      status: 2,
    }
    window.alert('已拒绝 Offer')
  } catch (error) {
    window.alert(error.message || '拒绝 Offer 失败')
  } finally {
    actionLoading.value = ''
  }
}

function formatDate(value) {
  if (!value) {
    return '-'
  }
  return String(value).replace('T', ' ').slice(0, 19)
}

function formatMoney(value) {
  if (value == null || value === '') {
    return '-'
  }
  return Number(value).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}
</script>

<template>
  <main class="offer-page">
    <section class="offer-hero">
      <p class="eyebrow">入职邀请</p>
      <h1>Offer 确认</h1>
      <p>请核对岗位与入职信息，确认后继续填写入职资料。</p>
    </section>

    <section v-if="loading" class="state-panel">正在加载 Offer...</section>
    <section v-else-if="errorMessage" class="state-panel error-state">
      {{ errorMessage }}
    </section>

    <template v-else-if="offer">
      <section class="offer-card">
        <div class="candidate-line">
          <div>
            <span>候选人</span>
            <strong>{{ offer.candidateName || '-' }}</strong>
          </div>
          <em>{{ statusMap[Number(offer.status || 0)] || '未知状态' }}</em>
        </div>

        <dl class="offer-grid">
          <div>
            <dt>手机号</dt>
            <dd>{{ offer.candidatePhone || '-' }}</dd>
          </div>
          <div>
            <dt>邮箱</dt>
            <dd>{{ offer.candidateEmail || '-' }}</dd>
          </div>
          <div>
            <dt>预计入职</dt>
            <dd>{{ formatDate(offer.expectedOnboardDate) }}</dd>
          </div>
          <div>
            <dt>Offer 过期</dt>
            <dd>{{ formatDate(offer.expireTime) }}</dd>
          </div>
          <div>
            <dt>岗位 ID</dt>
            <dd>{{ offer.positionId || '-' }}</dd>
          </div>
          <div>
            <dt>薪资</dt>
            <dd>{{ formatMoney(offer.offerSalary) }}</dd>
          </div>
        </dl>
      </section>

      <footer class="action-bar">
        <template v-if="canContinue">
          <button
            class="primary-button continue-button"
            type="button"
            :disabled="Boolean(actionLoading)"
            @click="handleContinue"
          >
            {{ actionLoading === 'continue' ? '进入中...' : '继续填写资料' }}
          </button>
        </template>
        <template v-else>
          <button
            class="secondary-button"
            type="button"
            :disabled="!canDecide || Boolean(actionLoading)"
            @click="handleReject"
          >
            {{ actionLoading === 'reject' ? '提交中...' : '拒绝' }}
          </button>
          <button
            class="primary-button"
            type="button"
            :disabled="!canDecide || Boolean(actionLoading)"
            @click="handleAccept"
          >
            {{ actionLoading === 'accept' ? '提交中...' : '同意并填写资料' }}
          </button>
        </template>
      </footer>
    </template>
  </main>
</template>

<style scoped lang="scss">
$app-bg: #f5f7fa;
$panel-bg: #ffffff;
$text-primary: #1f2933;
$text-secondary: #52616b;
$border-subtle: #e4e7eb;
$brand: #2f6f6d;
$danger: #b42318;
$page-gutter: 32px;
$action-bar-height: 144px;

.offer-page {
  width: 100%;
  max-width: 750px;
  min-height: 100vh;
  min-height: 100dvh;
  margin: 0 auto;
  padding: max(36px, env(safe-area-inset-top)) $page-gutter
    calc($action-bar-height + 40px + env(safe-area-inset-bottom));
  background: $app-bg;
}

.offer-hero {
  padding: 20px 0 36px;

  p {
    margin: 0;
    color: $text-secondary;
    font-size: 28px;
    line-height: 1.5;
  }
}

.eyebrow {
  margin-bottom: 12px !important;
  color: $brand !important;
  font-size: 26px !important;
  font-weight: 700;
}

h1 {
  margin: 0 0 16px;
  color: $text-primary;
  font-size: 56px;
  line-height: 1.2;
}

.state-panel,
.offer-card {
  padding: 32px;
  border: 1px solid $border-subtle;
  border-radius: 16px;
  background: $panel-bg;
  color: $text-secondary;
  font-size: 30px;
}

.error-state {
  color: $danger;
}

.candidate-line {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
  padding-bottom: 28px;
  border-bottom: 1px solid $border-subtle;

  span {
    display: block;
    margin-bottom: 10px;
    color: $text-secondary;
    font-size: 26px;
  }

  strong {
    color: $text-primary;
    font-size: 42px;
    line-height: 1.25;
  }

  em {
    flex: 0 0 auto;
    padding: 10px 18px;
    border-radius: 999px;
    color: $brand;
    background: #d6eee9;
    font-size: 24px;
    font-style: normal;
    font-weight: 700;
  }
}

.offer-grid {
  display: grid;
  gap: 24px;
  margin: 28px 0 0;

  div {
    display: grid;
    gap: 8px;
  }

  dt {
    color: $text-secondary;
    font-size: 26px;
  }

  dd {
    margin: 0;
    color: $text-primary;
    font-size: 32px;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }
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

  &:has(.continue-button) {
    grid-template-columns: 1fr;
  }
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
