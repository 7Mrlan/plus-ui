<template>
  <div class="p-2 app-container tool-build-page">
    <el-result
      icon="info"
      :title="t('toolBuild.title')"
      :sub-title="t('toolBuild.subTitle')"
    />
  </div>
</template>

<script setup name="Build" lang="ts">
import { useI18n } from 'vue-i18n';

const { t } = useI18n();
</script>
