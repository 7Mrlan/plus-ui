<template>
  <el-dropdown trigger="click" @command="handleLanguageChange">
    <button type="button" class="login-language-select" aria-label="切换语言">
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
@use '../styles/auth-layout' as auth;

.login-language-select {
  min-width: 112px;
  height: 34px;
  padding: 0 12px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: var(--login-ink, #111827);
  font-size: 14px;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  border: 1px solid var(--login-border, #d9e2ef);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.92);
  transition:
    border-color 180ms cubic-bezier(0.2, 0.8, 0.2, 1),
    box-shadow 180ms cubic-bezier(0.2, 0.8, 0.2, 1),
    color 180ms cubic-bezier(0.2, 0.8, 0.2, 1);
}

.login-language-select:hover {
  color: var(--login-accent, #176de6);
  border-color: var(--login-border-strong, #b8c7da);
}

.login-language-select:focus-visible {
  @include auth.focus-ring;
}

.language-arrow {
  width: 0;
  height: 0;
  margin-top: 2px;
  border-top: 5px solid currentcolor;
  border-right: 4px solid transparent;
  border-left: 4px solid transparent;
}
</style>
