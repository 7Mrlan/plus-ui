<template>
  <div>
    <svg-icon icon-class="question" @click="goto" />
  </div>
</template>

<script setup lang="ts">
/** 项目文档入口跟随当前部署的同源 API 路径，避免固定绑定开发环境地址。 */
const url = ref('/api');

function goto() {
  window.open(url.value);
}
</script>
