// translate router.meta.title, be used in breadcrumb sidebar tagsview
import type { RouteMeta } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { LanguageEnum } from '@/enums/LanguageEnum';
import i18n, { setI18nLanguage, type LanguageType } from '@/lang/index';

type TranslateParams = Record<string, unknown>;
type DotJoin<TPrefix extends string, TKey extends string> = TPrefix extends '' ? TKey : `${TPrefix}.${TKey}`;
/** 将嵌套语言包对象展开为点分隔 key 联合类型，让业务代码只能引用稳定的 i18n key。 */
export type ObjKeysToUnion<T, TPrefix extends string = ''> = T extends object
  ? {
      [K in keyof T]: ObjKeysToUnion<T[K], DotJoin<TPrefix, K & string>>;
    }[keyof T]
  : TPrefix;
/** 应用可翻译 key 的总入口；允许字符串兜底是为了兼容后端菜单和旧页面逐步迁移。 */
export type I18nKey = ObjKeysToUnion<LanguageType>;
/** 路由标题允许使用的 key 范围，包含后端菜单、应用路由和仅开发态加载的 HYN 文档目录。 */
export type RouteI18nKey = Extract<I18nKey, `route.${string}` | `app.route.${string}` | `hynDocs.catalog.title.${string}` | `hynDocs.layout.brandTitle`>;

/** 通过全局 i18n 实例翻译文案，供非 setup 文件和工具函数使用。 */
export const t = (key: I18nKey | string, params?: TranslateParams): string => {
  return i18n.global.t(key, params ?? {});
};

/** 切换当前应用语言，并同步 Vue I18n、持久化语言和 HTML lang 属性。 */
export const setAppLanguage = (language: LanguageEnum): LanguageEnum => {
  return setI18nLanguage(language);
};

/** 只在语言包中真实存在该 key 时翻译，避免后端菜单标题被 vue-i18n missing fallback 改写。 */
function translateRouteKey(routeKey: string): string | undefined {
  const hasKey = i18n.global.te(routeKey);
  return hasKey ? i18n.global.t(routeKey) : undefined;
}

/**
 * 翻译路由标题；没有语言 key 时回退到原始标题。
 */
export const translateRouteTitle = (title?: unknown, i18nKey?: unknown): string => {
  if (typeof i18nKey === 'string' && i18nKey.length > 0) {
    return translateRouteKey(i18nKey) ?? i18nKey;
  }
  if (typeof title !== 'string' || title.length === 0) {
    return '';
  }
  const routeKey = 'route.' + title;
  return translateRouteKey(routeKey) ?? title;
};

/** 翻译完整路由 meta，优先使用后端或本地路由提供的稳定 i18n key。 */
export const translateRouteMeta = (meta?: RouteMeta): string => {
  return translateRouteTitle(meta?.title, meta?.i18nKey);
};

/** 在组件 setup 中使用的 i18n 包装器，补充项目路由标题回退逻辑。 */
export const useAppI18n = () => {
  const composer = useI18n();

  const translate = (key: I18nKey | string, params?: TranslateParams): string => {
    return composer.t(key, params ?? {});
  };

  const translateRoute = (title?: unknown, i18nKey?: unknown): string => {
    if (typeof i18nKey === 'string' && i18nKey.length > 0) {
      return composer.te(i18nKey) ? composer.t(i18nKey) : i18nKey;
    }
    if (typeof title !== 'string' || title.length === 0) {
      return '';
    }
    const routeKey = 'route.' + title;
    if (composer.te(routeKey)) {
      return composer.t(routeKey);
    }
    return title;
  };

  return {
    ...composer,
    t: translate,
    setAppLanguage,
    translateRouteMeta: (meta?: RouteMeta) => translateRoute(meta?.title, meta?.i18nKey),
    translateRouteTitle: translateRoute
  };
};
