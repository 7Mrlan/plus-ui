<template>
  <div class="p-2 app-container monitor-druid-page">
    <el-result icon="info" title="提示" sub-title="RuoYi.Net 当前 Druid 页面仍在完善中。">
      <template #extra>
        <el-button type="primary" @click="handleBack">返回首页</el-button>
      </template>
    </el-result>
  </div>
</template>

<script setup name="Druid" lang="ts">
import router from '@/router';

const handleBack = () => {
  router.push('/');
};
</script>
