import type { RouteLocationRaw, RouteRecordRaw } from 'vue-router';
import router from '@/router';
import { useAppStore, type NavigationIntentTarget } from '@/store/modules/app';
import { usePermissionStore } from '@/store/modules/permission';
import { useTagsViewStore } from '@/store/modules/tagsView';
import { isHttp } from '@/utils/validate';

/** 快速缓存路由只需要菜单和页签先响应；内容骨架延迟出现，避免高频点击时反复创建大块 DOM。 */
const routeFallbackDelayMs = 120;
/** 延迟导航的代次号，用户连续点击时用递增值让旧 Promise 和 timer 自动失效。 */
let scheduledNavigationId = 0;
/** 等待下一帧后才执行的真实 router 跳转定时器，新的点击会取消旧任务。 */
let scheduledNavigationTimer: ReturnType<typeof setTimeout> | undefined;
/** 开发态 keep-alive miss 提示去重集合，避免路由 churn 时 console 洪泛影响性能判断。 */
const reportedVisitedCacheMisses = new Set<string>();

/** 真实 router 跳转队列任务，保留 replace 语义避免页签关闭等场景被改成 push。 */
type RouterNavigationTask = {
  to: RouteLocationRaw;
  replace: boolean;
  target: NavigationIntentTarget | undefined;
};

/** 当前正在执行的目标 fullPath，用空字符串表示没有活动跳转。 */
let activeRouterNavigationFullPath = '';
/** 路由跳转进行中收到的新目标，只保留最后一次以合并快速连点。 */
let queuedRouterNavigationTask: RouterNavigationTask | undefined;

/** 去掉 query/hash 后再匹配路由记录，避免同一页面不同筛选条件被误认为不同组件。 */
const trimQueryAndHash = (path: string): string => {
  return path.split(/[?#]/)[0] || '/';
};

/** 归一化内部路由路径，菜单和 router.resolve 结果都通过它对齐比较口径。 */
const normalizeRoutePath = (path: string): string => {
  const normalizedPath = path.replace(/\/+/g, '/');
  if (!normalizedPath) {
    return '/';
  }
  return normalizedPath.startsWith('/') ? normalizedPath : `/${normalizedPath}`;
};

/** 拼接父子路由路径；外链不参与应用内部导航意图，所以保持原值供上层过滤。 */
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

/** 把 Vue Router 动态路径转换为正则，只支持本项目菜单会产生的 `:id` 和 `(.*)` 通配形态。 */
const routePathToRegExp = (routePath: string): RegExp => {
  const pattern = routePath
    .split('/')
    .map(segment => {
      // 本项目只需要菜单动态段和 catch-all，超出这个范围应回到 router.resolve 真实结果处理。
      if (segment.startsWith(':')) {
        return segment.includes('(.*)') ? '.*' : '[^/]+';
      }
      return escapeRegExp(segment);
    })
    .join('/');
  return new RegExp(`^${pattern}$`);
};

/** 判断实际路径是否命中路由模板，用于未完全注册 matched 时从动态路由树补 meta。 */
const matchesRoutePath = (actualPath: string, routePath: string): boolean => {
  return actualPath === routePath || routePathToRegExp(routePath).test(actualPath);
};

/** 在动态路由树中递归查找目标路径，给视觉预反馈补齐 route name/meta/cache 信息。 */
const findRouteByPath = (path: string, routes: RouteRecordRaw[], basePath: string): RouteRecordRaw | undefined => {
  const targetPath = normalizeRoutePath(trimQueryAndHash(path));
  for (const route of routes) {
    // 后端菜单可返回相对 path，递归匹配必须按父路径累计成真实注册路径。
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

/** 外链不进入 AppMain 和 keep-alive，导航意图只负责应用内部页面。 */
const isExternalRouteTarget = (to: RouteLocationRaw): boolean => {
  if (typeof to === 'string') {
    return isHttp(to);
  }
  if ('path' in to && typeof to.path === 'string') {
    return isHttp(to.path);
  }
  return false;
};

/** keep-alive include 只接受字符串 name，symbol/null 路由名不能参与缓存命中判断。 */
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

/** 开发态提示“已访问但未进入 keep-alive”的路由，帮助区分真实刷新和缓存配置缺失。 */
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

/** 等一帧绘制再执行真实 router 跳转，让菜单点击的视觉反馈先落屏，降低快速连点时的 INP 体感。 */
const waitForNextPaint = (): Promise<void> => {
  return new Promise(resolve => {
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
      // 后台标签页不会稳定触发 RAF，退回宏任务保证导航不会被挂起。
      setTimeout(resolve, 0);
      return;
    }
    if (typeof requestAnimationFrame !== 'function') {
      setTimeout(resolve, 0);
      return;
    }
    requestAnimationFrame(() => {
      // RAF 后再排一个宏任务，让当前点击的样式和骨架状态先提交到浏览器。
      setTimeout(resolve, 0);
    });
  });
};

/** 取消尚未执行的延迟导航；后续点击会递增 id，使旧 Promise/timeout 自动失效。 */
const cancelScheduledNavigation = (): void => {
  scheduledNavigationId++;
  if (scheduledNavigationTimer) {
    clearTimeout(scheduledNavigationTimer);
    scheduledNavigationTimer = undefined;
  }
};

const isRouterNavigationActive = (): boolean => activeRouterNavigationFullPath !== '';

/**
 * 判断延迟导航是否仍然对应当前视觉导航意图。
 *
 * @param target 延迟导航创建时捕获的目标快照；没有视觉目标时保持原始路由行为。
 */
const isPendingNavigationIntentCurrent = (target: NavigationIntentTarget | undefined): boolean => {
  if (!target) {
    return true;
  }
  const appStore = useAppStore();
  return appStore.navigationIntent.active && appStore.navigationIntent.fullPath === target.fullPath;
};

/** 合并高频菜单点击，只让当前路由跳转完成后执行最新一次目标跳转。 */
const runRouterNavigationTask = (task: RouterNavigationTask): void => {
  if (!isPendingNavigationIntentCurrent(task.target)) {
    return;
  }
  if (isRouterNavigationActive()) {
    // 同一时间只允许一个 router 跳转；新目标覆盖旧队列，降低快速连点时的主线程压力。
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
      // 如果队列目标已经被当前路由命中，就不再发起一次等价导航。
      if (!nextTask || nextTask.target?.fullPath === router.currentRoute.value.fullPath) {
        return;
      }
      if (!isPendingNavigationIntentCurrent(nextTask.target)) {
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
    if (!isPendingNavigationIntentCurrent(target)) {
      return;
    }
    scheduledNavigationTimer = setTimeout(() => {
      scheduledNavigationTimer = undefined;
      if (navigationId !== scheduledNavigationId) {
        return;
      }
      if (!isPendingNavigationIntentCurrent(target)) {
        return;
      }
      runRouterNavigationTask({ to, replace, target });
    }, 0);
  });
  return target;
};
