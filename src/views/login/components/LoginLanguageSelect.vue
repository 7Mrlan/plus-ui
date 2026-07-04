<template>
  <el-dropdown trigger="click" @command="handleLanguageChange">
    <button type="button" class="login-language-select" :aria-label="t('app.aria.changeLanguage')">
      <span>{{ currentLanguageLabel }}</span>
      <span class="language-arrow" aria-hidden="true"></span>
    </button>
    <template #dropdown>
      <el-dropdown-menu>
        <el-dropdown-item :disabled="appStore.language === LanguageEnum.zh_CN" :command="LanguageEnum.zh_CN">
          {{ t('app.language.simplifiedChinese') }}
        </el-dropdown-item>
        <el-dropdown-item :disabled="appStore.language === LanguageEnum.en_US" :command="LanguageEnum.en_US">
          {{ t('app.language.english') }}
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
const { setAppLanguage, t } = useAppI18n();
// 语言标签集中映射到 i18n key，避免登录页各处重复硬编码语言名称。
const languageLabels = computed<Record<LanguageEnum, string>>(() => ({
  [LanguageEnum.zh_CN]: t('app.language.simplifiedChinese'),
  [LanguageEnum.en_US]: t('app.language.english')
}));

// 当前语言展示值只依赖 locale 和标签映射，切换语言后能立即刷新触发器文本。
const currentLanguageLabel = computed<string>(() => languageLabels.value[appStore.language]);

/** 校验 Element Plus dropdown command，只允许切换到项目声明支持的语言。 */
const resolveLanguageCommand = (command: string | number | object): LanguageEnum => {
  if (command === LanguageEnum.zh_CN || command === LanguageEnum.en_US) {
    return command;
  }
  throw new Error(t('app.language.unsupportedCommand', { command: String(command) }));
};

/** 切换登录页语言，同时同步全局 store 和 vue-i18n 当前语言。 */
const handleLanguageChange = (command: string | number | object): void => {
  const language = resolveLanguageCommand(command);
  if (language === appStore.language) {
    return;
  }
  setAppLanguage(language);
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
