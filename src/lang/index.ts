// 自定义国际化配置
import { useStorage } from '@vueuse/core';
import { createI18n } from 'vue-i18n';
import { LanguageEnum } from '@/enums/LanguageEnum';
import en_US from '@/lang/en_US';
import enUSApp from '@/lang/modules/en_US/app';
import enUSHynDocs from '@/lang/modules/en_US/hynDocs';
import zhCNApp from '@/lang/modules/zh_CN/app';
import zhCNHynDocs from '@/lang/modules/zh_CN/hynDocs';
import zh_CN from '@/lang/zh_CN';

type LocaleMessageRecord = Record<string, unknown>;
type LocaleModule = {
  default?: LocaleMessageRecord;
};

const supportedLanguages = [LanguageEnum.zh_CN, LanguageEnum.en_US] as const;
const htmlLanguageMap: Record<LanguageEnum, string> = {
  [LanguageEnum.zh_CN]: 'zh-CN',
  [LanguageEnum.en_US]: 'en-US'
};
const localeModules = import.meta.glob<LocaleModule>('./modules/*/*.ts', {
  eager: true
});

/** 判断传入值是否为项目支持的语言键。 */
export const isSupportedLanguage = (value: unknown): value is LanguageEnum => {
  return typeof value === 'string' && supportedLanguages.includes(value as LanguageEnum);
};

/** 将未知语言值归一化为项目支持的语言键，非法值回到中文。 */
export const normalizeLanguage = (value: unknown): LanguageEnum => {
  return isSupportedLanguage(value) ? value : LanguageEnum.zh_CN;
};

/** 返回当前语言对应的 HTML lang 属性值。 */
export const getHtmlLanguage = (language: LanguageEnum): string => {
  return htmlLanguageMap[language];
};

function isLocaleRecord(value: unknown): value is LocaleMessageRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function mergeLocaleRecord(base: LocaleMessageRecord, extra: LocaleMessageRecord): LocaleMessageRecord {
  const merged: LocaleMessageRecord = { ...base };
  Object.entries(extra).forEach(([key, value]) => {
    const currentValue = merged[key];
    merged[key] = isLocaleRecord(currentValue) && isLocaleRecord(value) ? mergeLocaleRecord(currentValue, value) : value;
  });
  return merged;
}

function getLocaleModuleNamespace(modulePath: string): string {
  const fileName = modulePath.split('/').pop() ?? '';
  return fileName.replace(/\.[^.]+$/, '');
}

function loadLocaleModuleMessages(language: LanguageEnum): LocaleMessageRecord {
  return Object.entries(localeModules)
    .filter(([modulePath]) => modulePath.includes(`/modules/${language}/`))
    .reduce<LocaleMessageRecord>((messages, [modulePath, module]) => {
      const namespace = getLocaleModuleNamespace(modulePath);
      return mergeLocaleRecord(messages, {
        [namespace]: module.default ?? {}
      });
    }, {});
}

function buildLocaleMessages(base: LocaleMessageRecord, language: LanguageEnum) {
  return mergeLocaleRecord(base, loadLocaleModuleMessages(language));
}

const messages = {
  [LanguageEnum.zh_CN]: buildLocaleMessages(zh_CN, LanguageEnum.zh_CN) as typeof zh_CN & {
    app: typeof zhCNApp;
    hynDocs: typeof zhCNHynDocs;
  },
  [LanguageEnum.en_US]: buildLocaleMessages(en_US, LanguageEnum.en_US) as typeof en_US & {
    app: typeof enUSApp;
    hynDocs: typeof enUSHynDocs;
  }
};

/**
 * 获取当前语言
 * @returns zh-cn|en ...
 */
export const getLanguage = (): LanguageEnum => {
  const language = useStorage<LanguageEnum>('language', LanguageEnum.zh_CN);
  return normalizeLanguage(language.value);
};

const i18n = createI18n({
  globalInjection: true,
  allowComposition: true,
  legacy: false,
  locale: getLanguage(),
  fallbackLocale: LanguageEnum.zh_CN,
  missingWarn: import.meta.env.DEV,
  fallbackWarn: import.meta.env.DEV,
  messages
});

/** 同步 Vue I18n、持久化语言和 HTML lang 属性。 */
export const setI18nLanguage = (language: LanguageEnum): LanguageEnum => {
  const normalizedLanguage = normalizeLanguage(language);
  const languageStorage = useStorage<LanguageEnum>('language', LanguageEnum.zh_CN);
  languageStorage.value = normalizedLanguage;
  i18n.global.locale.value = normalizedLanguage;
  if (typeof document !== 'undefined') {
    document.documentElement.lang = getHtmlLanguage(normalizedLanguage);
  }
  return normalizedLanguage;
};

setI18nLanguage(getLanguage());

export default i18n;

/** 中文语言包结构类型，作为 `$t` key 推导的基准字典。 */
export type LanguageType = (typeof messages)[LanguageEnum.zh_CN];
export type LanguageMessages = typeof messages;
