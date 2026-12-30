<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { querySwitchLoginToPosition, switchLoginToPosition } from './service'
import { getVenusToken, setVenusToken } from '@/utils/venusAuth'
import { normalizePositions } from '../utils/positions'

const route = useRoute()
const router = useRouter()
const positions = ref([])
const selectedKey = ref('')
const loading = ref(false)
const switching = ref(false)
const error = ref('')
const selectedPosition = computed(() => positions.value.find(item => item.key === selectedKey.value))
let requestVersion = 0

async function loadPositions() {
  const version = ++requestVersion
  loading.value = true
  error.value = ''
  positions.value = []
  selectedKey.value = ''
  try {
    const target = route.query.targetTenantId
    if (!Number(target)) throw new Error('缺少目标租户信息')
    const data = await querySwitchLoginToPosition()
    if (version !== requestVersion) return
    positions.value = normalizePositions(data, target)
    selectedKey.value = positions.value[0]?.key || ''
  } catch (err) {
    if (version === requestVersion) error.value = err.message || '岗位加载失败'
  } finally {
    if (version === requestVersion) loading.value = false
  }
  if (version === requestVersion && positions.value.length === 1) {
    await confirmSwitch()
  }
}

async function confirmSwitch() {
  const position = selectedPosition.value
  if (!position || switching.value || loading.value) return
  const token = getVenusToken()
  const redirect = route.query.redirect
  switching.value = true
  error.value = ''
  try {
    const data = await switchLoginToPosition({
      businessId: position.businessId,
      employeeId: position.employeeId,
      inaugurationId: position.inaugurationId,
    })
    if (getVenusToken() !== token) return
    if (!data?.token) throw new Error('未获取到登录凭证')
    setVenusToken(data.token, position.businessId)
    if (typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')) {
      await router.replace(redirect)
    }
  } catch (err) {
    error.value = err.message || '切换岗位失败'
  } finally {
    switching.value = false
  }
}

function cancel() {
  if (switching.value) return
  router.back()
}

watch(() => route.query.targetTenantId, loadPositions, { immediate: true })
</script>

<template>
  <main class="switch-page">
    <p v-if="loading || (positions.length === 1 && switching)" class="switch-status" role="status">
      {{ switching ? '正在切换岗位…' : '正在加载岗位…' }}
    </p>
    <section v-else class="switch-dialog" role="dialog" aria-modal="true" aria-labelledby="switch-title">
      <h1 id="switch-title">切换岗位</h1>
      <p v-if="positions.length > 1" class="description">请切换至目标业务线下的岗位，继续查看页面。</p>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <p v-else-if="!positions.length" class="description">当前账号在目标业务线下暂无可切换岗位</p>
      <div v-if="positions.length > 1" class="position-list">
        <label v-for="position in positions" :key="position.key" class="position-option"
          :class="{ selected: selectedKey === position.key }">
          <input v-model="selectedKey" type="radio" :value="position.key" :disabled="switching" />
          <span>
            <strong>{{ position.businessName || '业务岗位' }}</strong>
            <small>{{ [position.companyName, position.organizationName, position.jobTitle].filter(Boolean).join(' / ') }}</small>
          </span>
        </label>
      </div>
      <div class="actions">
        <button :disabled="switching" @click="cancel">取消</button>
        <button v-if="error && !positions.length" class="primary" :disabled="loading" @click="loadPositions">重试</button>
        <button v-else class="primary" :disabled="loading || switching || !selectedPosition" @click="confirmSwitch">
          {{ switching ? '切换中…' : positions.length === 1 ? '重试切换' : '确认切换' }}
        </button>
      </div>
    </section>
  </main>
</template>

<style scoped>
.switch-page {
  min-height: 100vh;
  min-height: 100dvh;
  display: grid;
  place-items: center;
  padding: 1.25rem;
  background: #35364580;
}
.switch-status { color: #475569; font-size: .9375rem; }
.switch-page:has(.switch-status) { background: #f5f7fa; }
.switch-dialog {
  width: 100%;
  max-width: 480px;
  padding: 1.5rem;
  background: white;
  border-radius: 1rem;
  box-shadow: 0 1rem 3rem #161b3030;
}
h1 { margin: 0; font-size: 1.25rem; }
.description { color: #687386; font-size: .9rem; line-height: 1.6; }
.error { color: #b42318; font-size: .875rem; }
.position-list { display: grid; gap: .75rem; max-height: 50vh; overflow: auto; }
.position-option {
  display: flex;
  align-items: center;
  gap: .75rem;
  padding: .875rem;
  border: 1px solid #dee5ee;
  border-radius: .625rem;
  cursor: pointer;
}
.position-option.selected { background: #eef5ff; border-color: #2563eb; }
.position-option input { accent-color: #2563eb; flex: none; }
.position-option span { display: grid; gap: .35rem; overflow-wrap: anywhere; }
.position-option small { font-size: .8rem; color: #687386; }
.actions { display: flex; gap: .75rem; margin-top: 1.5rem; }
.actions button { flex: 1; min-height: 2.75rem; border: 0; border-radius: .625rem; color: #475569; background: #f1f5f9; cursor: pointer; touch-action: manipulation; }
.actions .primary { color: white; background: #2563eb; }
.actions button:disabled { opacity: .5; cursor: default; }
</style>
