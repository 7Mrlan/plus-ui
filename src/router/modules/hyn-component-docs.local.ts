import type { RouteRecordRaw } from 'vue-router';
import { getHynComponentDocEntry } from '@/views/component/hyn/docs/catalog';

const docPageModules = import.meta.glob('../../views/component/hyn/docs/pages/*.vue', { eager: true });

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
 * 缺少 catalog 元信息时，根据 slug 生成可读标题。
 */
const toReadableTitle = (slug: string): string => {
  return slug
    .split('-')
    .filter(Boolean)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
};

/**
 * 自动生成每个 HYN 组件文档的本地子路由，并 eager 载入以提升文档导航切换速度。
 */
const createHynComponentDocRoutes = (): RouteRecordRaw[] => {
  return Object.entries(docPageModules)
    .map(([path, routeModule]) => {
      const slug = extractDocSlug(path);
      const entry = getHynComponentDocEntry(slug);
      return {
        path: slug,
        name: `HynComponentDoc${toPascalCase(slug)}`,
        component: (routeModule as { default: RouteRecordRaw['component'] }).default,
        meta: {
          title: entry?.title ?? toReadableTitle(slug),
          noCache: true,
          breadcrumb: false
        }
      };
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
      meta: { title: 'hynComponentDocs', i18nKey: 'app.route.hynComponentDocs', noCache: true, breadcrumb: false }
    },
    ...createHynComponentDocRoutes()
  ]
};

export default hynComponentDocsRoute;
