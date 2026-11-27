import type { RouteRecordRaw } from 'vue-router';
import { defineStore } from 'pinia';
import { ref } from 'vue';
import { getRouters } from '@/api/menu';
import ParentView from '@/components/ParentView/index.vue';
import InnerLink from '@/layout/components/InnerLink/index.vue';
import Layout from '@/layout/index.vue';
import auth from '@/plugins/auth';
import { constantRoutes, dynamicRoutes, getDynamicRoutesRevision, registerDynamicRoutes } from '@/router';
import store from '@/store';
import { createCustomNameComponent, type PreloadableComponentLoader } from '@/utils/createCustomNameComponent';
import { t } from '@/utils/i18n';
import { isHttp } from '@/utils/validate';

/** 后端 component 字符串到页面 chunk 的原始映射；排除本地 HYN 文档，避免生产路由把教学页面打进依赖图。 */
const modules = import.meta.glob(['./../../views/**/*.vue']);
/** 归一化后的视图查找表，动态路由解析和预加载都走同一套路径口径。 */
const viewModuleMap = new Map<string, () => Promise<any>>();
for (const path in modules) {
  const viewsIndex = path.indexOf('/views/');
  if (viewsIndex === -1) continue;
  const dir = path.substring(viewsIndex + 7, path.lastIndexOf('.vue'));
  viewModuleMap.set(dir, modules[path] as () => Promise<any>);
}

const viewPathAliases: Record<string, string> = {
  'monitor/logininfor': 'monitor/logininfo/index',
  'monitor/logininfor/index': 'monitor/logininfo/index'
};

/**
 * 解析动态路由组件前应用后端到前端的视图路径别名。
 */
const resolveViewPath = (view: unknown): string | undefined => {
  if (typeof view !== 'string') {
    return undefined;
  }
  return viewPathAliases[view] ?? view;
};

/**
 * 把菜单 query 里的 pageCode 落到路由 meta。
 *
 * @remarks
 * 渲染器不能信任 URL query，否则用户改地址就能切到另一个页面的 schema。
 * 菜单是页面编码的唯一来源，URL query 只作为深链兜底。
 */
const applyMenuPageCode = (route: RouteRecordRaw): void => {
  const menuQuery = (route as RouteRecordRaw & { query?: unknown }).query;
  if (typeof menuQuery !== 'string' || menuQuery.length === 0) {
    return;
  }
  try {
    const parsed = JSON.parse(menuQuery) as Record<string, unknown>;
    if (typeof parsed.pageCode === 'string' && parsed.pageCode.length > 0) {
      route.meta = { ...route.meta, pageCode: parsed.pageCode };
    }
  } catch {
    // query 不是合法 JSON 时保持原样，渲染器会按路径兜底。
  }
};

/**
 * RuoYi.Net 目录菜单有时会返回空组件，按层级归一为前端布局组件。
 */
const resolveRouteComponent = (route: RouteRecordRaw, lastRouter?: RouteRecordRaw) => {
  const componentName = route.component?.toString();
  const hasChildren = Array.isArray(route.children) && route.children.length > 0;
  if (componentName === 'Layout' || (!lastRouter && !componentName && hasChildren)) {
    return Layout;
  }
  if (componentName === 'ParentView' || (lastRouter && !componentName && hasChildren)) {
    return ParentView;
  }
  if (componentName === 'InnerLink') {
    return InnerLink;
  }
  return loadView(route.component, String(route.name ?? route.path));
};

/** 权限路由 store，负责后端菜单路由转换、动态路由注册和路由组件预加载。 */
export const usePermissionStore = defineStore('permission', () => {
  const routes = ref<RouteRecordRaw[]>([]);
  const addRoutes = ref<RouteRecordRaw[]>([]);
  const defaultRoutes = ref<RouteRecordRaw[]>([]);
  const topbarRouters = ref<RouteRecordRaw[]>([]);
  const sidebarRouters = ref<RouteRecordRaw[]>([]);
  const registeredRoutesRevision = ref<number>();
  /** 进行中的菜单路由生成任务，多个并发导航只应触发一次 /getRouters 和一次动态路由注册。 */
  let pendingGenerateRoutes: Promise<RouteRecordRaw[]> | undefined;
  /** 路由表重置代数；生成期间发生退出/换 token 时用它丢弃上一会话的菜单结果。 */
  let routeStateGeneration = 0;

  const getRoutes = (): RouteRecordRaw[] => {
    return routes.value as RouteRecordRaw[];
  };
  const getDefaultRoutes = (): RouteRecordRaw[] => {
    return defaultRoutes.value as RouteRecordRaw[];
  };
  const getSidebarRoutes = (): RouteRecordRaw[] => {
    return sidebarRouters.value as RouteRecordRaw[];
  };
  const getTopbarRoutes = (): RouteRecordRaw[] => {
    return topbarRouters.value as RouteRecordRaw[];
  };

  const setRoutes = (newRoutes: RouteRecordRaw[]): void => {
    addRoutes.value = newRoutes;
    routes.value = constantRoutes.concat(newRoutes);
  };
  const setDefaultRoutes = (routes: RouteRecordRaw[]): void => {
    defaultRoutes.value = constantRoutes.concat(routes);
  };
  const setTopbarRoutes = (routes: RouteRecordRaw[]): void => {
    topbarRouters.value = routes;
  };
  const setSidebarRouters = (routes: RouteRecordRaw[]): void => {
    sidebarRouters.value = routes;
  };

  /**
   * 判断当前菜单缓存是否已经和真实 router 动态路由注册状态保持一致。
   */
  const hasGeneratedRoutes = (): boolean => {
    return sidebarRouters.value.length > 0 && registeredRoutesRevision.value === getDynamicRoutesRevision();
  };

  /**
   * 清理权限路由缓存，避免退出或换 token 后继续复用上一轮用户菜单。
   */
  const clearRoutes = (): void => {
    // 递增代数并丢弃进行中的生成任务，避免上一会话的响应在退出/换 token 后重新写回路由表。
    routeStateGeneration += 1;
    pendingGenerateRoutes = undefined;
    routes.value = [];
    addRoutes.value = [];
    defaultRoutes.value = [];
    topbarRouters.value = [];
    sidebarRouters.value = [];
    registeredRoutesRevision.value = undefined;
  };

  /**
   * 加载后端路由记录、解析组件并注册动态路由。
   *
   * @param generation 发起请求时的路由表代数；响应返回时代数已变化说明会话被重置，必须丢弃旧结果。
   */
  const loadAndRegisterRoutes = async (generation: number): Promise<RouteRecordRaw[]> => {
    const res = await getRouters();
    if (generation !== routeStateGeneration) {
      // 请求期间发生退出/换 token：不注册上一会话的菜单，直接返回当前路由表让守卫按新会话重试。
      return routes.value as RouteRecordRaw[];
    }
    const data = Array.isArray(res.data) ? res.data : [];
    const sdata = structuredClone(data);
    const rdata = structuredClone(data);
    const defaultData = structuredClone(data);
    const sidebarRoutes = filterAsyncRouter(sdata);
    const rewriteRoutes = filterAsyncRouter(rdata, undefined, true);
    const defaultRoutes = filterAsyncRouter(defaultData);
    const asyncRoutes = filterDynamicRoutes(dynamicRoutes);
    const registerableRoutes: RouteRecordRaw[] = [...asyncRoutes, ...rewriteRoutes].filter(route => !isHttp(route.path));
    const revision = registerDynamicRoutes(registerableRoutes);
    setRoutes(rewriteRoutes);
    setSidebarRouters(constantRoutes.concat(sidebarRoutes));
    setDefaultRoutes(sidebarRoutes);
    setTopbarRoutes(defaultRoutes);
    registeredRoutesRevision.value = revision;
    // 路由name重复检查
    duplicateRouteChecker(asyncRoutes, sidebarRoutes);
    return rewriteRoutes;
  };

  /**
   * 生成当前用户的动态路由。
   *
   * @remarks
   * 首屏并发导航（多个守卫同时初始化）必须复用同一次生成结果，
   * 否则会重复请求 /getRouters 并反复 resetDynamicRoutes/addRoute，
   * 让菜单缓存和真实路由表短暂不一致，也会放大“点击菜单无响应”的窗口。
   */
  const generateRoutes = (): Promise<RouteRecordRaw[]> => {
    if (pendingGenerateRoutes) {
      return pendingGenerateRoutes;
    }
    const generation = routeStateGeneration;
    const promise = loadAndRegisterRoutes(generation).finally(() => {
      // 只清理自己；生成期间 clearRoutes 可能已经让守卫发起了新一轮生成。
      if (pendingGenerateRoutes === promise) {
        pendingGenerateRoutes = undefined;
      }
    });
    pendingGenerateRoutes = promise;
    return promise;
  };

  /**
   * 将后端路由组件字符串转换为实际 Vue 组件加载器。
   */
  const filterAsyncRouter = (
    asyncRouterMap: RouteRecordRaw[],
    lastRouter?: RouteRecordRaw,
    type = false
  ): RouteRecordRaw[] => {
    return asyncRouterMap.filter(route => {
      if (type && route.children) {
        route.children = filterChildren(route.children, undefined);
      }
      applyMenuPageCode(route);
      route.component = resolveRouteComponent(route, lastRouter);
      if (route.children != null && route.children && route.children.length) {
        route.children = filterAsyncRouter(route.children, route, type);
      } else {
        delete route.children;
        delete route.redirect;
      }
      return true;
    });
  };
  /**
   * 将 ParentView 子路由拉平为继承路径的可路由子节点。
   */
  const filterChildren = (childrenMap: RouteRecordRaw[], lastRouter?: RouteRecordRaw): RouteRecordRaw[] => {
    let children: RouteRecordRaw[] = [];
    childrenMap.forEach(el => {
      el.path = lastRouter ? lastRouter.path + '/' + el.path : el.path;
      if (el.children && el.children.length && el.component?.toString() === 'ParentView') {
        children = children.concat(filterChildren(el.children, el));
      } else {
        children.push(el);
      }
    });
    return children;
  };
  return {
    routes,
    topbarRouters,
    sidebarRouters,
    defaultRoutes,

    getRoutes,
    getDefaultRoutes,
    getSidebarRoutes,
    getTopbarRoutes,

    setRoutes,
    clearRoutes,
    generateRoutes,
    hasGeneratedRoutes,
    setSidebarRouters
  };
});

/**
 * 按当前用户角色或权限过滤本地动态路由。
 */
export const filterDynamicRoutes = (routes: RouteRecordRaw[]) => {
  const res: RouteRecordRaw[] = [];
  routes.forEach(route => {
    if (route.permissions) {
      if (auth.hasPermiOr(route.permissions)) {
        res.push(route);
      }
    } else if (route.roles) {
      if (auth.hasRoleOr(route.roles)) {
        res.push(route);
      }
    }
  });
  return res;
};

/**
 * 将后端视图路径解析为具名异步组件，失败时回退到 404 视图。
 */
export const loadView = (view: unknown, name: string) => {
  const viewPath = resolveViewPath(view);
  const loader = viewPath ? viewModuleMap.get(viewPath) : undefined;
  if (loader) {
    return createCustomNameComponent(loader, { name });
  }
  const fallbackLoader = viewModuleMap.get('error/404');
  if (fallbackLoader) {
    console.warn(`Cannot resolve route component: ${String(view)}; fallback to error/404`);
    return createCustomNameComponent(fallbackLoader, { name });
  }
  console.warn(`Cannot resolve route component: ${String(view)}; fallback view is missing`);
  return undefined;
};

/**
 * 判断路由组件是否支持显式预加载。
 */
export const isPreloadableRouteComponent = (component: unknown): component is PreloadableComponentLoader => {
  return typeof component === 'function' && typeof (component as PreloadableComponentLoader).preload === 'function';
};

/**
 * 预加载指定路由记录的页面 chunk，不触发接口请求。
 */
export const preloadRouteRecord = async (route: RouteRecordRaw): Promise<void> => {
  const component = route.component;
  if (!isPreloadableRouteComponent(component)) {
    return;
  }
  await component.preload();
};

/** 去掉查询参数和 hash，让菜单预加载只按路由 path 查找组件记录。 */
const trimQueryAndHash = (path: string): string => {
  return path.split(/[?#]/)[0] || '/';
};

/** 归一化动态路由路径，处理后端菜单可能返回的重复斜杠或缺少前导斜杠。 */
const normalizeRoutePath = (path: string): string => {
  const normalizedPath = path.replace(/\/+/g, '/');
  if (normalizedPath === '') {
    return '/';
  }
  return normalizedPath.startsWith('/') ? normalizedPath : `/${normalizedPath}`;
};

/** 拼接父子路由路径；外链保持原样，内部相对路径按 Vue Router 注册结果归一化。 */
const joinRoutePath = (basePath: string, routePath: string): string => {
  if (isHttp(routePath)) {
    return routePath;
  }
  if (routePath.startsWith('/')) {
    return normalizeRoutePath(routePath);
  }
  return normalizeRoutePath(`${basePath}/${routePath}`);
};

/** 匹配真实访问路径和路由模板，支持 `:id` 这类动态段。 */
const matchesRoutePath = (actualPath: string, routePath: string): boolean => {
  if (actualPath === routePath) {
    return true;
  }
  const pattern = routePath.replace(/:[^/]+/g, '[^/]+');
  return new RegExp(`^${pattern}$`).test(actualPath);
};

/** 在动态路由树中递归查找目标路径，用于菜单和页签 hover/focus 时预热页面 chunk。 */
const findRouteByPath = (
  path: string,
  routes: RouteRecordRaw[],
  basePath: string
): RouteRecordRaw | undefined => {
  const targetPath = normalizeRoutePath(trimQueryAndHash(path));
  for (const route of routes) {
    // 后端菜单可能返回相对 path，递归时必须用累计父路径还原真实 router 注册路径。
    const routePath = joinRoutePath(basePath, route.path);
    if (matchesRoutePath(targetPath, routePath)) {
      return route;
    }
    if (route.children?.length) {
      const matchedChild = findRouteByPath(targetPath, route.children, routePath);
      if (matchedChild) {
        return matchedChild;
      }
    }
  }
  return undefined;
};

/**
 * 按路径查找并预加载页面组件，用于菜单和页签 hover/focus 预热 chunk。
 */
export const preloadRoutePath = async (path: string, routes: RouteRecordRaw[]): Promise<void> => {
  const route = findRouteByPath(path, routes, '');
  if (!route) {
    return;
  }
  await preloadRouteRecord(route);
};

/**
 * 在 setup 上下文外暴露 permission store。
 */
export const usePermissionStoreHook = () => {
  return usePermissionStore(store);
};

/** 重复路由诊断只关心本地动态路由和后端菜单共有的最小字段。 */
interface Route {
  /** 路由名称；重复名称会导致动态 404 或 keep-alive 匹配异常。 */
  name?: string | symbol;
  /** 路由路径。 */
  path: string;
  /** 嵌套路由。 */
  children?: Route[];
}

/**
 * 报告重复路由名称，因为它们可能导致动态 404 路由失败。
 */
function duplicateRouteChecker(localRoutes: Route[], routes: Route[]) {
  /**
   * 拉平嵌套路由记录以检查重复名称。
   */
  function flatRoutes(routes: Route[]) {
    const res: Route[] = [];
    routes.forEach(route => {
      if (route.children) {
        res.push(...flatRoutes(route.children));
      } else {
        res.push(route);
      }
    });
    return res;
  }

  const allRoutes = flatRoutes([...localRoutes, ...routes]);

  const nameList = new Set<string>();
  const reportedDuplicateNames = new Set<string>();
  allRoutes.forEach(route => {
    const name = route.name?.toString() ?? '';
    if (!name) return;
    if (nameList.has(name)) {
      if (reportedDuplicateNames.has(name)) {
        return;
      }
      reportedDuplicateNames.add(name);
      const message = t('app.routeDiagnostics.duplicateRouteMessage', { name });
      console.warn(message);
      ElNotification({
        title: t('app.routeDiagnostics.duplicateRouteTitle'),
        message,
        type: 'warning'
      });
      return;
    }
    nameList.add(name);
  });
}
