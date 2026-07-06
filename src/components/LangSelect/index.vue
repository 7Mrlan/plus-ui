<template>
  <el-dropdown trigger="click" :persistent="false" @command="handleLanguageChange">
    <div class="lang-select--style">
      <svg-icon icon-class="language" />
    </div>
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
import SvgIcon from '@/components/SvgIcon/index.vue';
import { LanguageEnum } from '@/enums/LanguageEnum';
import { useAppStore } from '@/store/modules/app';
import { useAppI18n } from '@/utils/i18n';

const appStore = useAppStore();
const { setAppLanguage, t } = useAppI18n();

const handleLanguageChange = (lang: string) => {
  const language = lang as LanguageEnum;
  setAppLanguage(language);
  appStore.changeLanguage(language);
  ElMessage.success(t('language.switchSuccess'));
};
</script>

<style lang="scss" scoped>
.lang-select--style {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;

  :deep(.svg-icon) {
    width: 16px;
    height: 16px;
  }
}
</style>
