import type { RouteRecordRaw } from 'vue-router';
import Layout from '@/layout/index.vue';
import { getHynComponentDocEntry } from '@/views/component/hyn/docs/catalog';

const docPageModules = import.meta.glob('../../views/component/hyn/docs/pages/*.vue');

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
 * 将 kebab-case slug 转成稳定路由 name 后缀。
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
 * 自动生成每个 HYN 组件文档的本地子路由，避免新增组件时手改 router/index.ts。
 */
const createHynComponentDocRoutes = (): RouteRecordRaw[] => {
  return Object.entries(docPageModules)
    .map(([path, component]) => {
      const slug = extractDocSlug(path);
      const entry = getHynComponentDocEntry(slug);
      return {
        path: slug,
        name: `HynComponentDoc${toPascalCase(slug)}`,
        component: component as RouteRecordRaw['component'],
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

export const hynComponentDocsRoute: RouteRecordRaw = {
  path: '/component/hyn',
  component: Layout,
  hidden: true,
  children: [
    {
      path: '',
      component: () => import('@/views/component/hyn/layout.vue'),
      children: [
        {
          path: '',
          name: 'HynComponentDocsHome',
          component: () => import('@/views/component/hyn/index.vue'),
          meta: { title: 'HYN组件文档', noCache: true, breadcrumb: false }
        },
        ...createHynComponentDocRoutes()
      ]
    }
  ]
};
