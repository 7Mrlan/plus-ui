// translate router.meta.title, be used in breadcrumb sidebar tagsview
import { useI18n } from 'vue-i18n';
import i18n from '@/lang/index';

type TranslateParams = Record<string, unknown>;

export const t = (key: string, params?: TranslateParams): string => {
  return i18n.global.t(key, params ?? {});
};

/**
 * 获取国际化路由，如果不存在则原生返回
 * @param title 路由名称
 * @returns {string}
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
