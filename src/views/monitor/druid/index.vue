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

/**
 * Druid 监控未在当前前端开放时返回首页。
 *
 * @remarks
 * 保留独立入口页是为了兼容后台菜单配置，点击返回只做前端导航，不触发任何监控接口请求。
 */
const handleBack = (): void => {
  router.push('/');
};
</script>
