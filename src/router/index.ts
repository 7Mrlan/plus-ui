import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
/* Layout */
import Layout from '@/layout/index.vue';

/**
 * Note: 路由配置项
 *
 * hidden: true                     // 当设置 true 的时候该路由不会再侧边栏出现 如401，login等页面，或者如一些编辑页面/edit/1
 * alwaysShow: true                 // 当你一个路由下面的 children 声明的路由大于1个时，自动会变成嵌套的模式--如组件页面
 *                                  // 只有一个时，会将那个子路由当做根路由显示在侧边栏--如引导页面
 *                                  // 若你想不管路由下面的 children 声明的个数都显示你的根路由
 *                                  // 你可以设置 alwaysShow: true，这样它就会忽略之前定义的规则，一直显示根路由
 * redirect: noRedirect             // 当设置 noRedirect 的时候该路由在面包屑导航中不可被点击
 * name:'router-name'               // 设定路由的名字，一定要填写不然使用<keep-alive>时会出现各种问题
 * query: '{"id": 1, "name": "ry"}' // 访问路由的默认传递参数
 * roles: ['admin', 'common']       // 访问路由的角色权限
 * permissions: ['a:a:a', 'b:b:b']  // 访问路由的菜单权限
 * meta : {
    noCache: true                   // 如果设置为true，则不会被 <keep-alive> 缓存(默认 false)
    title: 'title'                  // 设置该路由在侧边栏和面包屑中展示的名字
    icon: 'svg-name'                // 设置该路由的图标，对应路径src/assets/icons/svg
    breadcrumb: false               // 如果设置为false，则不会在breadcrumb面包屑中显示
    activeMenu: '/system/user'      // 当路由设置了该属性，则会高亮相对应的侧边栏。
  }
 */

// 公共路由
export const constantRoutes: RouteRecordRaw[] = [
  {
    path: '/redirect',
    component: Layout,
    hidden: true,
    children: [
      {
        path: '/redirect/:path(.*)',
        component: () => import('@/views/redirect/index.vue')
      }
    ]
  },
  {
    path: '/login',
    component: () => import('@/views/login.vue'),
    hidden: true
  },
  {
    path: '/oauth2/callback',
    component: () => import('@/views/login.vue'),
    hidden: true
  },
  {
    path: '/register',
    component: () => import('@/views/register.vue'),
    hidden: true
  },
  {
    path: '/401',
    component: () => import('@/views/error/401.vue'),
    hidden: true
  },
  {
    path: '/error',
    component: Layout,
    hidden: true,
    children: [
      {
        path: '',
        name: 'Error',
        component: () => import('@/views/error/index.vue'),
        meta: { title: 'error', i18nKey: 'app.route.error', noCache: true }
      }
    ]
  },
  {
    path: '',
    component: Layout,
    redirect: '/index',
    children: [
      {
        path: '/index',
        component: () => import('@/views/index.vue'),
        name: 'Index',
        meta: { title: 'home', i18nKey: 'app.route.home', icon: 'dashboard', affix: true }
      }
    ]
  },
  {
    path: '/user',
    component: Layout,
    hidden: true,
    redirect: 'noredirect',
    children: [
      {
        path: 'profile',
        component: () => import('@/views/system/user/profile/index.vue'),
        name: 'Profile',
        meta: { title: 'profile', i18nKey: 'app.route.profile', icon: 'user' }
      }
    ]
  },
  {
    path: '/application-switch',
    component: () => import('@/views/sso/applicationSwitch/index.vue'),
    name: 'ApplicationSwitch',
    hidden: true,
    meta: { title: 'applicationSwitch', i18nKey: 'app.route.applicationSwitch', noCache: true }
  },
  {
    path: '/:pathMatch(.*)*',
    component: () => import('@/views/error/404.vue'),
    hidden: true
  }
];

/**
 * 本地声明的动态路由，运行时按用户权限追加到路由表。
 *
 * @remarks
 * 这里主要承载分配角色、分配用户等隐藏业务页；后端菜单动态路由仍由权限 store 转换后注册。
 */
export const dynamicRoutes: RouteRecordRaw[] = [
  {
    path: '/system/user-auth',
    component: Layout,
    hidden: true,
    permissions: ['system:user:edit'],
    children: [
      {
        path: 'role/:userId',
        component: () => import('@/views/system/user/authRole.vue'),
        name: 'AuthRole',
        meta: { title: 'assignRole', i18nKey: 'app.route.assignRole', activeMenu: '/system/user' }
      }
    ]
  },
  {
    path: '/system/role-auth',
    component: Layout,
    hidden: true,
    permissions: ['system:role:edit'],
    children: [
      {
        path: 'user/:roleId',
        component: () => import('@/views/system/role/authUser.vue'),
        name: 'AuthUser',
        meta: { title: 'assignUser', i18nKey: 'app.route.assignUser', activeMenu: '/system/role' }
      }
    ]
  },
  {
    path: '/system/dict-data',
    component: Layout,
    hidden: true,
    permissions: ['system:dict:list'],
    children: [
      {
        path: 'index/:dictId',
        component: () => import('@/views/system/dict/data.vue'),
        name: 'DictData',
        meta: { title: 'dictData', i18nKey: 'app.route.dictData', activeMenu: '/system/dict' }
      }
    ]
  },
  {
    path: '/tool/gen-edit',
    component: Layout,
    hidden: true,
    permissions: ['tool:gen:edit'],
    children: [
      {
        path: 'index/:tableId',
        component: () => import('@/views/tool/gen/editTable.vue'),
        name: 'GenEdit',
        meta: { title: 'editGeneratorConfig', i18nKey: 'app.route.editGeneratorConfig', activeMenu: '/tool/gen' }
      }
    ]
  }
];

/**
 * 创建路由
 */
const router = createRouter({
  history: createWebHistory(import.meta.env.VITE_APP_CONTEXT_PATH),
  routes: constantRoutes,
  // 刷新时，滚动条位置还原
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition;
    }
    return { top: 0 };
  }
});

type RouteRemover = () => void;

/** 当前权限流程注册的动态路由移除函数，登出或换账号时按注册顺序反向清理。 */
const dynamicRouteRemovers: RouteRemover[] = [];
/** 动态路由版本号，permission store 用它判断缓存路由是否仍匹配当前 router。 */
let dynamicRoutesRevision = 0;

/** 本地开发路由模块导出形态，兼容默认导出单路由和具名 routes 数组。 */
interface LocalRouteModule {
  default?: RouteRecordRaw | RouteRecordRaw[];
  routes?: RouteRecordRaw[];
}

// HYN 文档是本地开发辅助路由，即使环境变量误配也不能进入生产构建的动态路由注册链路。
const hynComponentDocsEnabled = import.meta.env.DEV && import.meta.env.VITE_ENABLE_HYN_COMPONENT_DOCS === 'true';
/** HYN 文档路由懒加载入口，仅在显式开发配置开启时创建，避免生产打包文档页面。 */
const loadHynComponentDocsRoute = hynComponentDocsEnabled ? () => import('./modules/hyn-component-docs.local') : undefined;
/** 本地开发路由是否已经注册，防止路由守卫多次进入时重复 addRoute。 */
let localRoutesLoaded = false;
/** 本地开发路由正在加载的 Promise，用于合并并发守卫中的同一份导入任务。 */
let localRoutesLoading: Promise<void> | undefined;

/**
 * 统一读取文档路由模块导出，兼容默认导出单路由和 routes 数组两种形式。
 */
const normalizeLocalRoutes = (routeModule: LocalRouteModule): RouteRecordRaw[] => {
  const exportedRoutes = routeModule.routes ?? routeModule.default ?? [];
  return Array.isArray(exportedRoutes) ? exportedRoutes : [exportedRoutes];
};

/**
 * 仅在显式开启 HYN 组件文档时加载文档路由，测试构建可发布，生产构建保持不打包。
 */
const loadLocalDevelopmentRoutes = async (): Promise<void> => {
  if (loadHynComponentDocsRoute === undefined || localRoutesLoaded) {
    return;
  }

  // 多个路由守卫可能同时触发，复用同一个 import Promise，确保本地文档路由只注册一次。
  localRoutesLoading ??= loadHynComponentDocsRoute().then(routeModule => {
    normalizeLocalRoutes(routeModule as LocalRouteModule).forEach(route => {
      router.addRoute(route);
    });
    localRoutesLoaded = true;
  });

  await localRoutesLoading;
};

/**
 * 清理通过权限流程注册的动态路由，避免登出或换账号后保留旧权限路由。
 */
export const resetDynamicRoutes = (): void => {
  const removers = dynamicRouteRemovers.splice(0, dynamicRouteRemovers.length);
  for (let index = removers.length - 1; index >= 0; index--) {
    removers[index]();
  }
  dynamicRoutesRevision += 1;
};

/**
 * 返回动态路由状态版本，用于判断 permission store 缓存是否仍对应当前 router。
 */
export const getDynamicRoutesRevision = (): number => {
  return dynamicRoutesRevision;
};

/**
 * 注册当前用户可访问的动态路由，注册前会先清掉上一轮权限路由。
 */
export const registerDynamicRoutes = (routes: RouteRecordRaw[]): number => {
  resetDynamicRoutes();
  routes.forEach(route => {
    dynamicRouteRemovers.push(router.addRoute(route));
  });
  return dynamicRoutesRevision;
};

router.beforeEach(async to => {
  // 本地文档路由只在 DEV 且显式开启时才存在；生产和普通开发入口直接放行，不创建额外 chunk 引用。
  if (loadHynComponentDocsRoute === undefined || localRoutesLoaded) {
    return true;
  }

  // 第一次访问本地文档时可能先命中 404 兜底，加载完成后需要重新 resolve 目标地址。
  const matchedCatchAll = to.matched.some(route => route.path === '/:pathMatch(.*)*');
  await loadLocalDevelopmentRoutes();
  const resolvedRoute = router.resolve(to.fullPath);
  // 如果原本是 404、加载本地路由后变成真实页面，返回同一 fullPath 让 Vue Router 重新匹配一次。
  if (matchedCatchAll && resolvedRoute.matched.some(route => route.path !== '/:pathMatch(.*)*')) {
    return to.fullPath;
  }

  return true;
});

export default router;
