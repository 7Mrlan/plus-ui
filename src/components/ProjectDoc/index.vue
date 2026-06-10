<template>
  <div>
    <svg-icon icon-class="question" @click="goto" />
  </div>
</template>

<script setup lang="ts">
const url = ref('https://gitlab.hynn.com.cn/WebServer/c-sso/CloudOAuthSSOClient');

function goto() {
  window.open(url.value);
}
</script>
