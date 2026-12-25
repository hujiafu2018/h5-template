<script setup>
import GuideVideo from './GuideVideo.vue'
import mark from './tan-mark.png'

defineProps({
  product: { type: Object, required: true },
})

let activeVideo

function pausePreviousVideo(video) {
  if (activeVideo !== video) activeVideo?.pause()
  activeVideo = video
}
</script>

<template>
  <main class="page detail">
    <header class="hero">
      <img class="mark" :src="mark" width="88" height="129" alt="潭">
      <h1 class="title">{{ product.title }}<span>食用方法</span></h1>
      <figure class="hero-figure">
        <img v-bind="product.photo">
        <figcaption>*图片仅供参考</figcaption>
      </figure>
    </header>

    <div class="detail-body">
      <section class="intro">
        <h2>产品详情介绍</h2>
        <ul>
          <li v-for="item in product.intro" :key="item">{{ item }}</li>
        </ul>
      </section>

      <section aria-label="食用方法">
        <h2 class="methods-title"><span>食用方法 <em>日常烹饪</em></span></h2>
        <article v-for="recipe in product.recipes" :key="recipe.title" class="recipe">
          <h3>{{ recipe.title }}</h3>
          <GuideVideo v-if="recipe.video" :media="recipe.video" @playing="pausePreviousVideo" />
          <h4>食材</h4>
          <ul v-if="Array.isArray(recipe.ingredients)">
            <li v-for="item in recipe.ingredients" :key="item">{{ item }}</li>
          </ul>
          <p v-else>{{ recipe.ingredients }}</p>
          <h4>步骤</h4>
          <ol>
            <li v-for="step in recipe.steps" :key="step">{{ step }}</li>
          </ol>
        </article>
      </section>
    </div>

    <nav class="footer" aria-label="页面导航">
      <RouterLink class="back" :to="{ name: 'TradeSausageGuide' }">返回选择</RouterLink>
    </nav>
  </main>
</template>
