import type { RouteRecordRaw } from 'vue-router';
import { LanguageEnum } from '@/enums/LanguageEnum';
import { mergeAppLocaleMessages } from '@/lang';
import enUSHynDocs from '@/lang/modules/en_US/hynDocs';
import zhCNHynDocs from '@/lang/modules/zh_CN/hynDocs';
import { getHynComponentDocEntry } from '@/views/component/hyn/docs/catalog';

/** Vite glob 懒加载后的 Vue SFC 模块形状，路由只需要它的默认组件导出。 */
interface DocPageModule {
  default: RouteRecordRaw['component'];
}

/**
 * HYN 文档页懒加载表。
 *
 * @remarks
 * 文档页包含大量示例和代码块，必须按子路由懒加载；本地文档入口开启时也不能让所有文档页进入业务首屏。
 */
const docPageModules = import.meta.glob<DocPageModule>('../../views/component/hyn/docs/pages/*.vue');

/** 注册 HYN 本地文档语言包，避免生产和开发打包主语言包携带文档文案。 */
const registerHynComponentDocLocaleMessages = (): void => {
  mergeAppLocaleMessages(LanguageEnum.zh_CN, 'hynDocs', zhCNHynDocs);
  mergeAppLocaleMessages(LanguageEnum.en_US, 'hynDocs', enUSHynDocs);
};

registerHynComponentDocLocaleMessages();

/**
 * 从 import.meta.glob 的文件路径中提取文档 slug。
 */
const extractDocSlug = (path: string): string => {
  const matched = path.match(/\/pages\/([^/]+)\.vue$/);
  if (!matched?.[1]) {
    throw new Error(`无法从 HYN 组件文档路径提取 slug: ${path}`);
  }
  return matched[1];
};

/**
 * 将 kebab-case slug 转换成稳定路由 name 后缀。
 */
const toPascalCase = (slug: string): string => {
  return slug
    .split('-')
    .filter(Boolean)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
};

/**
 * 自动生成每个 HYN 组件文档的本地子路由。
 *
 * @remarks
 * 这里故意保留 `loadRouteModule` 作为 component，让 Vue Router 在访问具体文档页时才下载页面 chunk。
 */
const createHynComponentDocRoutes = (): RouteRecordRaw[] => {
  return Object.entries(docPageModules)
    .map(([path, loadRouteModule]) => {
      const slug = extractDocSlug(path);
      const entry = getHynComponentDocEntry(slug);
      // component 直接保存 glob loader，Vue Router 只有进入该文档页时才会下载对应 chunk。
      const route: RouteRecordRaw = {
        path: slug,
        name: `HynComponentDoc${toPascalCase(slug)}`,
        component: loadRouteModule,
        meta: {
          title: slug,
          ...(entry ? { i18nKey: entry.titleKey } : {}),
          noCache: true,
          breadcrumb: false
        }
      };
      return route;
    })
    .toSorted((left, right) => {
      const leftEntry = getHynComponentDocEntry(left.path);
      const rightEntry = getHynComponentDocEntry(right.path);
      return (leftEntry?.order ?? 9999) - (rightEntry?.order ?? 9999);
    });
};

/** HYN 组件文档的本地隐藏路由入口，独立于后端菜单路由生成。 */
export const hynComponentDocsRoute: RouteRecordRaw = {
  path: '/component/hyn',
  component: () => import('@/views/component/hyn/layout.vue'),
  hidden: true,
  children: [
    {
      path: '',
      name: 'HynComponentDocsHome',
      component: () => import('@/views/component/hyn/index.vue'),
      meta: { title: 'hynComponentDocs', i18nKey: 'hynDocs.layout.brandTitle', noCache: true, breadcrumb: false }
    },
    ...createHynComponentDocRoutes()
  ]
};

export default hynComponentDocsRoute;
