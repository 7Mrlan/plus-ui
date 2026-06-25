// translate router.meta.title, be used in breadcrumb sidebar tagsview
import { useI18n } from 'vue-i18n';
import i18n from '@/lang/index';

type TranslateParams = Record<string, unknown>;

/** 通过全局 i18n 实例翻译文案，供非 setup 文件和工具函数使用。 */
export const t = (key: string, params?: TranslateParams): string => {
  return i18n.global.t(key, params ?? {});
};

/**
 * 翻译路由标题；没有语言 key 时回退到原始标题。
 */
export const translateRouteTitle = (title?: unknown): string => {
  if (typeof title !== 'string' || title.length === 0) {
    return '';
  }
  const routeKey = 'route.' + title;
  const hasKey = i18n.global.te(routeKey);
  if (hasKey) {
    const translatedTitle = i18n.global.t(routeKey);
    return translatedTitle;
  }
  return title;
};

/** 在组件 setup 中使用的 i18n 包装器，补充项目路由标题回退逻辑。 */
export const useAppI18n = () => {
  const composer = useI18n();

  const translate = (key: string, params?: TranslateParams): string => {
    return composer.t(key, params ?? {});
  };

  const translateRoute = (title?: unknown): string => {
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
    translateRouteTitle: translateRoute
  };
};
