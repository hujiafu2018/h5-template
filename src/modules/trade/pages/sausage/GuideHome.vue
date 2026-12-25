<script setup>
import { useRoute } from 'vue-router'
import { products } from './guide-content'
import mark from './tan-mark.png'

const route = useRoute()
const choices = [
  { route: 'TradeSausageBacon', title: '腊肉食用方法', photo: products.bacon.photo },
  { route: 'TradeSausageOriginal', title: '香肠食用方法', photo: products.sausage.photo },
]
</script>

<template>
  <main class="page home">
    <header class="home-header">
      <img class="mark" :src="mark" width="88" height="129" alt="潭">
      <h1 class="title">{{ route.meta.title }}</h1>
    </header>

    <nav class="choices" aria-label="选择产品">
      <RouterLink
        v-for="choice in choices"
        :key="choice.route"
        class="choice"
        :to="{ name: choice.route }"
        :aria-label="`查看${choice.title}`"
      >
        <img v-bind="choice.photo">
        <div class="choice-label">
          <h2>{{ choice.title }}</h2>
          <span class="cta">点击查看</span>
        </div>
      </RouterLink>
    </nav>
  </main>
</template>
