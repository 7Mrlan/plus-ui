<template>
  <div v-loading="loading" :style="'height:' + height">
    <iframe :src="url" frameborder="no" style="width: 100%; height: 100%" scrolling="auto" />
  </div>
</template>

<script setup lang="ts">
import { propTypes } from '@/utils/propTypes';

const props = defineProps({
  src: propTypes.string.isRequired
});

const iframeHeightOffset = 94.5;
// iframe 高度跟随视口计算，避免外链页和主框架产生双滚动条。
const height = ref(document.documentElement.clientHeight - iframeHeightOffset + 'px;');
// iframe 加载态只覆盖外链内容区域，路由级加载反馈由外层框架负责。
const loading = ref(true);
const url = computed(() => props.src);
let loadingTimer: ReturnType<typeof setTimeout> | undefined;

function updateIframeHeight(): void {
  height.value = document.documentElement.clientHeight - iframeHeightOffset + 'px;';
}

onMounted(() => {
  loadingTimer = setTimeout(() => {
    loading.value = false;
  }, 300);
  window.addEventListener('resize', updateIframeHeight);
});

onBeforeUnmount(() => {
  if (loadingTimer) {
    clearTimeout(loadingTimer);
    loadingTimer = undefined;
  }
  window.removeEventListener('resize', updateIframeHeight);
});
</script>
