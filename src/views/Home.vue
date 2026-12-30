<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { getVenusToken } from '@/utils/venusAuth'

const router = useRouter()
const loggedIn = ref(Boolean(getVenusToken()))

function goToLogin() {
  return router.push({
    name: 'IamVenusAuthByPhone',
    query: { redirect: '/' },
  })
}
</script>

<template>
  <main class="home-page">
    <a-card :bordered="false">
      <a-typography-title :level="3">首页</a-typography-title>
      <a-space direction="vertical" size="middle" style="width: 100%">
        <a-alert
          :message="loggedIn ? '检测到登录凭证' : '请先登录'"
          :type="loggedIn ? 'success' : 'info'"
          show-icon
        />
        <a-button type="primary" size="large" block @click="goToLogin">
          {{ loggedIn ? '重新登录' : '手机验证码登录' }}
        </a-button>
      </a-space>
    </a-card>
  </main>
</template>

<style scoped lang="scss">
.home-page {
  width: 100%;
  max-width: 680px;
  margin: 0 auto;
  padding: 48px 32px;
}
</style>
