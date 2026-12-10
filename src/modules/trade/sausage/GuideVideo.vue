<script setup>
import { ref } from 'vue'

defineProps({
  media: { type: Object, required: true },
})

const emit = defineEmits(['playing'])
const video = ref(null)
const started = ref(false)
const failed = ref(false)

async function play() {
  started.value = true
  try {
    await video.value.play()
  } catch (error) {
    if (error.name === 'NotSupportedError') failed.value = true
    started.value = false
  }
}

function onPlaying(event) {
  started.value = true
  emit('playing', event.currentTarget)
}
</script>

<template>
  <div class="video-frame">
    <video
      ref="video"
      :src="media.src"
      :poster="media.poster"
      :controls="started && !failed"
      :aria-label="media.title"
      width="1920"
      height="1080"
      playsinline
      webkit-playsinline
      preload="none"
      @playing="onPlaying"
      @error="failed = true"
    ></video>

    <button
      v-if="!started && !failed"
      class="start-video"
      type="button"
      :aria-label="`播放《${media.title}》`"
      @click="play"
    >
      <span class="play-icon" aria-hidden="true"></span>
    </button>

    <p v-if="failed" class="video-error" role="status">
      <a :href="media.src">打开《{{ media.title }}》视频</a>
    </p>
  </div>
</template>
