// 自定义国际化配置
import { useStorage } from '@vueuse/core';
import { createI18n } from 'vue-i18n';
import { LanguageEnum } from '@/enums/LanguageEnum';
import en_US from '@/lang/en_US';
import enUSApp from '@/lang/modules/en_US/app';
import type enUSHynDocs from '@/lang/modules/en_US/hynDocs';
import zhCNApp from '@/lang/modules/zh_CN/app';
import type zhCNHynDocs from '@/lang/modules/zh_CN/hynDocs';
import zh_CN from '@/lang/zh_CN';

/** 运行时语言包片段，按 namespace 递归合并，叶子节点保持 unknown 交给 vue-i18n 消费。 */
type LocaleMessageRecord = Record<string, unknown>;
/** Vite glob 加载到的单个语言模块形态，只读取 default 导出的文案对象。 */
type LocaleModule = {
  default?: LocaleMessageRecord;
};
/** vue-i18n 运行时语言包读写最小接口，用于按需合并 HYN 文档等大体积文案。 */
interface RuntimeLocaleMessageApi {
  getLocaleMessage(language: LanguageEnum): LocaleMessageRecord;
  setLocaleMessage(language: LanguageEnum, message: LocaleMessageRecord): void;
}

const supportedLanguages = [LanguageEnum.zh_CN, LanguageEnum.en_US] as const;
/** HTML lang 属性映射，和应用内部 LanguageEnum 分离，避免把枚举值直接暴露给浏览器语义。 */
const htmlLanguageMap: Record<LanguageEnum, string> = {
  [LanguageEnum.zh_CN]: 'zh-CN',
  [LanguageEnum.en_US]: 'en-US'
};
/** VueUse 会为每个 useStorage 实例注册 window.storage 监听；语言状态必须是模块级单例，避免请求拦截器和路由流程反复调用 getLanguage 时累积监听器。 */
const languageStorage = useStorage<LanguageEnum>('language', LanguageEnum.zh_CN);
/** 启动时 eager 加载的业务语言模块；HYN 文档文案显式排除，进入文档路由后再合并。 */
const localeModules = import.meta.glob<LocaleModule>(['./modules/*/*.ts', '!./modules/*/hynDocs.ts'], {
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

/** 判断运行时语言包片段是否可继续递归合并，数组和 null 都不能当作命名空间对象处理。 */
function isLocaleRecord(value: unknown): value is LocaleMessageRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** 递归合并同语言的基础包和模块包；同名叶子节点以后加载的模块包为准。 */
function mergeLocaleRecord(base: LocaleMessageRecord, extra: LocaleMessageRecord): LocaleMessageRecord {
  const merged: LocaleMessageRecord = { ...base };
  Object.entries(extra).forEach(([key, value]) => {
    const currentValue = merged[key];
    // 只有两侧都是普通对象时递归合并；字符串、数组等叶子值由后加载模块覆盖。
    merged[key] = isLocaleRecord(currentValue) && isLocaleRecord(value) ? mergeLocaleRecord(currentValue, value) : value;
  });
  return merged;
}

/** 从 `modules/<language>/<namespace>.ts` 路径提取命名空间，避免语言目录名进入最终 key。 */
function getLocaleModuleNamespace(modulePath: string): string {
  const fileName = modulePath.split('/').pop() ?? '';
  return fileName.replace(/\.[^.]+$/, '');
}

/** 加载指定语言下的业务模块语言包；HYN 文档包被 glob 排除，只能由文档路由按需合并。 */
function loadLocaleModuleMessages(language: LanguageEnum): LocaleMessageRecord {
  return Object.entries(localeModules)
    .filter(([modulePath]) => modulePath.includes(`/modules/${language}/`))
    .reduce<LocaleMessageRecord>((messages, [modulePath, module]) => {
      const namespace = getLocaleModuleNamespace(modulePath);
      // 文件名就是命名空间，例如 modules/zh_CN/app.ts 会合并到 app.*。
      return mergeLocaleRecord(messages, {
        [namespace]: module.default ?? {}
      });
    }, {});
}

/** 构建应用启动时的语言包，保留基础框架文案并叠加当前语言的业务模块命名空间。 */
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
  return normalizeLanguage(languageStorage.value);
};

/** 应用全局 vue-i18n 实例；生产关闭 missing/fallback warning，避免正常业务访问产生 console retention。 */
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

/**
 * 合并按需加载的命名空间语言包。
 *
 * @remarks
 * HYN 本地文档语言包体积较大，不应进入业务主语言包。这里把 vue-i18n 的强 schema 边界收窄为运行时
 * `Record`，只允许按命名空间合并已经加载的本地文档文案。
 */
export const mergeAppLocaleMessages = (language: LanguageEnum, namespace: string, moduleMessages: LocaleMessageRecord): void => {
  const runtimeLocaleApi = i18n.global as unknown as RuntimeLocaleMessageApi;
  const currentMessages = runtimeLocaleApi.getLocaleMessage(language);
  runtimeLocaleApi.setLocaleMessage(
    language,
    mergeLocaleRecord(currentMessages, {
      [namespace]: moduleMessages
    })
  );
};

/** 同步 Vue I18n、持久化语言和 HTML lang 属性。 */
export const setI18nLanguage = (language: LanguageEnum): LanguageEnum => {
  const normalizedLanguage = normalizeLanguage(language);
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
/** 完整语言包映射类型，供懒加载文案合并时保持各语言结构一致。 */
export type LanguageMessages = typeof messages;
