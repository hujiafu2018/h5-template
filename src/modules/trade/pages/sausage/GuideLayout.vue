<script setup>
import { onBeforeUnmount, watch } from 'vue'
import { useRoute } from 'vue-router'
import './guide.scss'

const route = useRoute()
const previousTitle = document.title

watch(() => route.meta.title, (title) => {
  if (route.meta.module === 'trade') document.title = title
}, { immediate: true })

onBeforeUnmount(() => {
  document.title = previousTitle
})
</script>

<template>
  <div class="sausage-guide no-vw">
    <div class="guide-container">
      <RouterView />
    </div>
  </div>
</template>
