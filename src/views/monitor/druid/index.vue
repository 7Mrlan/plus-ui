<template>
  <div class="p-2 app-container monitor-druid-page">
    <el-result icon="info" :title="t('app.monitorDruid.title')" :sub-title="t('app.monitorDruid.subtitle')">
      <template #extra>
        <el-button type="primary" @click="handleBack">{{ t('app.monitorDruid.backHome') }}</el-button>
      </template>
    </el-result>
  </div>
</template>

<script setup name="Druid" lang="ts">
import router from '@/router';
import { useAppI18n } from '@/utils/i18n';

const { t } = useAppI18n();

const handleBack = (): void => {
  router.push('/');
};
</script>
