<template>
  <div class="p-2 app-container tool-swagger-page">
    <i-frame :src="swaggerUrl" />
  </div>
</template>

<script setup name="Swagger" lang="ts">
import IFrame from '@/components/iFrame/index.vue';

const backendBaseUrl = String(import.meta.env.VITE_APP_BASE_URL || import.meta.env.VITE_APP_BASE_API).replace(/\/$/, '');
const swaggerUrl = computed(() => `${backendBaseUrl}/swagger-ui/index.html`);
</script>
