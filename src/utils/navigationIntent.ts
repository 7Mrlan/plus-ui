import type { RouteLocationRaw, RouteRecordRaw } from 'vue-router';
import router from '@/router';
import { useAppStore, type NavigationIntentTarget } from '@/store/modules/app';
import { usePermissionStore } from '@/store/modules/permission';
import { useTagsViewStore } from '@/store/modules/tagsView';
import { isHttp } from '@/utils/validate';

const routeFallbackDelayMs = 0;
let scheduledNavigationId = 0;
let scheduledNavigationTimer: ReturnType<typeof setTimeout> | undefined;
const reportedVisitedCacheMisses = new Set<string>();

type RouterNavigationTask = {
  to: RouteLocationRaw;
  replace: boolean;
  target: NavigationIntentTarget | undefined;
};

let activeRouterNavigationFullPath = '';
let queuedRouterNavigationTask: RouterNavigationTask | undefined;

const trimQueryAndHash = (path: string): string => {
  return path.split(/[?#]/)[0] || '/';
};

const normalizeRoutePath = (path: string): string => {
  const normalizedPath = path.replace(/\/+/g, '/');
  if (!normalizedPath) {
    return '/';
  }
  return normalizedPath.startsWith('/') ? normalizedPath : `/${normalizedPath}`;
};

const joinRoutePath = (basePath: string, routePath: string): string => {
  if (isHttp(routePath)) {
    return routePath;
  }
  if (routePath.startsWith('/')) {
    return normalizeRoutePath(routePath);
  }
  return normalizeRoutePath(`${basePath}/${routePath}`);
};

const escapeRegExp = (value: string): string => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

const routePathToRegExp = (routePath: string): RegExp => {
  const pattern = routePath
    .split('/')
    .map(segment => {
      if (segment.startsWith(':')) {
        return segment.includes('(.*)') ? '.*' : '[^/]+';
      }
      return escapeRegExp(segment);
    })
    .join('/');
  return new RegExp(`^${pattern}$`);
};

const matchesRoutePath = (actualPath: string, routePath: string): boolean => {
  return actualPath === routePath || routePathToRegExp(routePath).test(actualPath);
};

const findRouteByPath = (path: string, routes: RouteRecordRaw[], basePath: string): RouteRecordRaw | undefined => {
  const targetPath = normalizeRoutePath(trimQueryAndHash(path));
  for (const route of routes) {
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

const isExternalRouteTarget = (to: RouteLocationRaw): boolean => {
  if (typeof to === 'string') {
    return isHttp(to);
  }
  if ('path' in to && typeof to.path === 'string') {
    return isHttp(to.path);
  }
  return false;
};

const getRouteName = (name: string | symbol | null | undefined): string => {
  return typeof name === 'string' ? name : '';
};

/**
 * 解析 router-link target，生成可用于 UI 预响应的路由目标。
 */
export const resolveRouteTargetLocation = (
  to: RouteLocationRaw,
  routes: RouteRecordRaw[]
): NavigationIntentTarget | undefined => {
  if (isExternalRouteTarget(to)) {
    return undefined;
  }

  const resolved = router.resolve(to);
  if (!resolved.path) {
    return undefined;
  }

  const matchedRecord = findRouteByPath(resolved.path, routes, '');
  const resolvedMeta = Object.keys(resolved.meta).length > 0 ? resolved.meta : matchedRecord?.meta ?? {};

  return {
    path: resolved.path,
    fullPath: resolved.fullPath || resolved.path,
    name: resolved.name ?? matchedRecord?.name,
    meta: resolvedMeta,
    matched: [...resolved.matched],
    query: { ...resolved.query },
    params: { ...resolved.params },
    hash: resolved.hash || ''
  };
};

/**
 * 判断目标路由是否已经命中 keep-alive 缓存。
 */
export const isCachedRouteTarget = (target: NavigationIntentTarget, cachedViews: string[]): boolean => {
  const routeName = getRouteName(target.name);
  return Boolean(routeName && !target.meta?.noCache && cachedViews.includes(routeName));
};

const warnVisitedCacheMiss = (target: NavigationIntentTarget, cachedViews: string[]): void => {
  if (!import.meta.env.DEV) {
    return;
  }
  const tagsViewStore = useTagsViewStore();
  const visited = tagsViewStore.getVisitedViews().some(view => view.path === target.path);
  if (!visited) {
    return;
  }
  const routeName = getRouteName(target.name);
  const reason = !routeName
    ? 'missing route.name'
    : target.meta?.noCache
      ? 'meta.noCache=true'
      : 'cachedViews does not include route.name';
  const warningKey = `${target.fullPath}|${reason}`;
  if (reportedVisitedCacheMisses.has(warningKey)) {
    return;
  }
  reportedVisitedCacheMisses.add(warningKey);
  console.warn('[route cache] visited route missed keep-alive cache; route skeleton will be shown.', {
    path: target.path,
    fullPath: target.fullPath,
    name: routeName,
    noCache: target.meta?.noCache,
    cachedViews,
    reason
  });
};

const waitForNextPaint = (): Promise<void> => {
  return new Promise(resolve => {
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
      setTimeout(resolve, 0);
      return;
    }
    if (typeof requestAnimationFrame !== 'function') {
      setTimeout(resolve, 0);
      return;
    }
    requestAnimationFrame(() => {
      setTimeout(resolve, 0);
    });
  });
};

const cancelScheduledNavigation = (): void => {
  scheduledNavigationId++;
  if (scheduledNavigationTimer) {
    clearTimeout(scheduledNavigationTimer);
    scheduledNavigationTimer = undefined;
  }
};

const isRouterNavigationActive = (): boolean => activeRouterNavigationFullPath !== '';

/** 合并高频菜单点击，只让当前路由跳转完成后执行最新一次目标跳转。 */
const runRouterNavigationTask = (task: RouterNavigationTask): void => {
  if (isRouterNavigationActive()) {
    queuedRouterNavigationTask = task;
    return;
  }
  activeRouterNavigationFullPath = task.target?.fullPath || router.resolve(task.to).fullPath || '';
  const navigation = task.replace ? router.replace(task.to) : router.push(task.to);
  navigation
    .catch(error => {
      if (import.meta.env.DEV) {
        console.warn('[route navigation] deferred navigation failed.', {
          path: task.target?.path,
          fullPath: task.target?.fullPath,
          error
        });
      }
    })
    .finally(() => {
      activeRouterNavigationFullPath = '';
      const nextTask = queuedRouterNavigationTask;
      queuedRouterNavigationTask = undefined;
      if (!nextTask || nextTask.target?.fullPath === router.currentRoute.value.fullPath) {
        return;
      }
      runRouterNavigationTask(nextTask);
    });
};

/**
 * 记录路由导航意图，让菜单、页签和内容区在真实路由完成前先响应交互。
 */
export const markNavigationIntent = (to: RouteLocationRaw): NavigationIntentTarget | undefined => {
  cancelScheduledNavigation();
  const permissionStore = usePermissionStore();
  const target = resolveRouteTargetLocation(to, permissionStore.getRoutes());
  if (!target || target.meta?.link || target.path.startsWith('/redirect/')) {
    return undefined;
  }

  const appStore = useAppStore();
  if (target.fullPath === router.currentRoute.value.fullPath) {
    appStore.clearNavigationIntent('same-route');
    appStore.finishRouteLoading();
    return target;
  }

  const tagsViewStore = useTagsViewStore();
  const cachedViews = tagsViewStore.getCachedViews();
  appStore.setNavigationIntent(target);
  appStore.startRouteLoading(target.fullPath, true, routeFallbackDelayMs);
  if (!isCachedRouteTarget(target, cachedViews)) {
    warnVisitedCacheMiss(target, cachedViews);
  }
  return target;
};

/**
 * 先提交视觉反馈，等浏览器完成一帧绘制后再执行真实路由跳转。
 */
export const navigateAfterVisualFeedback = (to: RouteLocationRaw, replace: boolean): NavigationIntentTarget | undefined => {
  const target = markNavigationIntent(to);
  if (target?.fullPath === router.currentRoute.value.fullPath && !isRouterNavigationActive()) {
    return target;
  }

  const navigationId = scheduledNavigationId;
  void waitForNextPaint().then(() => {
    if (navigationId !== scheduledNavigationId) {
      return;
    }
    scheduledNavigationTimer = setTimeout(() => {
      scheduledNavigationTimer = undefined;
      if (navigationId !== scheduledNavigationId) {
        return;
      }
      runRouterNavigationTask({ to, replace, target });
    }, 0);
  });
  return target;
};
