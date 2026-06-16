<template>
  <el-dropdown trigger="click" @command="handleLanguageChange">
    <button type="button" class="login-language-select">
      <span>{{ currentLanguageLabel }}</span>
      <span class="language-arrow" aria-hidden="true"></span>
    </button>
    <template #dropdown>
      <el-dropdown-menu>
        <el-dropdown-item :disabled="appStore.language === LanguageEnum.zh_CN" :command="LanguageEnum.zh_CN">
          简体中文
        </el-dropdown-item>
        <el-dropdown-item :disabled="appStore.language === LanguageEnum.en_US" :command="LanguageEnum.en_US">
          English
        </el-dropdown-item>
      </el-dropdown-menu>
    </template>
  </el-dropdown>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { LanguageEnum } from '@/enums/LanguageEnum';
import { useAppStore } from '@/store/modules/app';
import { useAppI18n } from '@/utils/i18n';

const appStore = useAppStore();
const { locale, t } = useAppI18n();
const languageLabels: Record<LanguageEnum, string> = {
  [LanguageEnum.zh_CN]: '简体中文',
  [LanguageEnum.en_US]: 'English'
};

const currentLanguageLabel = computed<string>(() => languageLabels[appStore.language]);

const resolveLanguageCommand = (command: string | number | object): LanguageEnum => {
  if (command === LanguageEnum.zh_CN || command === LanguageEnum.en_US) {
    return command;
  }
  throw new Error(`不支持的语言切换命令: ${String(command)}`);
};

const handleLanguageChange = (command: string | number | object): void => {
  const language = resolveLanguageCommand(command);
  if (language === appStore.language) {
    return;
  }
  locale.value = language;
  appStore.changeLanguage(language);
  ElMessage.success(t('language.switchSuccess'));
};
</script>

<style lang="scss" scoped>
.login-language-select {
  min-width: clamp(104px, 7.2vw, 128px);
  height: clamp(32px, 3.2vh, 40px);
  padding: 0 clamp(10px, 1vw, 14px);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: #303133;
  font-size: clamp(14px, 0.95vw, 16px);
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  background: #fff;
}

.language-arrow {
  width: 0;
  height: 0;
  margin-top: 2px;
  border-top: 5px solid #606266;
  border-right: 4px solid transparent;
  border-left: 4px solid transparent;
}
</style>
