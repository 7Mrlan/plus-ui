<template>
  <el-config-provider :locale="appStore.locale" :size="appStore.size">
    <router-view v-slot="{ Component }">
      <component :is="Component" v-if="Component" @vue:mounted="finishInitialLoaderAfterPaint" />
    </router-view>
  </el-config-provider>
</template>

<script setup lang="ts">
import { hynGlobalConfig, provideHynGlobalConfig } from '@/components/Hyn/config';
import { useAppStore } from '@/store/modules/app';
import { useSettingsStore } from '@/store/modules/settings';
import { finishInitialLoaderAfterPaint } from '@/utils/initialLoader';
import { handleThemeStyle } from '@/utils/theme';

const appStore = useAppStore();
provideHynGlobalConfig(hynGlobalConfig);

onMounted(() => {
  nextTick(() => {
    // 初始化主题样式
    handleThemeStyle(useSettingsStore().theme);
  });
});
</script>
