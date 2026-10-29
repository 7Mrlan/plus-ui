import type { RouteLocationMatched, RouteMeta } from 'vue-router';
import { useStorage } from '@vueuse/core';
import enUS from 'element-plus/es/locale/lang/en';
import zhCN from 'element-plus/es/locale/lang/zh-cn';
import { defineStore } from 'pinia';
import { computed, reactive, ref } from 'vue';
import { LanguageEnum } from '@/enums/LanguageEnum';
import { normalizeLanguage, setI18nLanguage } from '@/lang';
import { navigationIntentTimeoutMs } from '@/utils/navigationTiming';

/** 侧栏开关的附加视觉选项，避免调用方直接修改 sidebar 内部动画状态。 */
type SidebarCloseOptions = {
  withoutAnimation: boolean;
};

/** 路由切换骨架屏状态，`targetFullPath` 用来防止旧定时器误显示新页面 loading。 */
type RouteLoadingState = {
  active: boolean;
  visible: boolean;
  targetFullPath: string;
};

/** 菜单点击后的临时高亮状态，真实路由确认后必须回落到 router 当前值。 */
type VisualActiveRouteState = {
  active: boolean;
  path: string;
  fullPath: string;
};

type NavigationIntentStatus = 'idle' | 'pending';

/** 菜单点击后到路由确认前的目标路由快照。 */
export type NavigationIntentTarget = {
  /** 目标路由基础路径。 */
  path: string;
  /** 目标路由完整路径，包含 query 和 hash。 */
  fullPath: string;
  /** 目标路由名称，可能来自后端动态路由或本地路由。 */
  name: string | symbol | null | undefined;
  /** 目标路由 meta，供菜单高亮和页签展示使用。 */
  meta: RouteMeta;
  /** 目标路由匹配链，用于判断布局和父级菜单关系。 */
  matched: RouteLocationMatched[];
  /** 目标路由 query 参数快照。 */
  query: Record<string, unknown>;
  /** 目标路由 params 参数快照。 */
  params: Record<string, unknown>;
  /** 目标路由 hash 片段。 */
  hash: string;
};

/** 导航意图的运行态快照，用来把视觉预反馈和真实 Vue Router 生命周期解耦。 */
type NavigationIntentState = NavigationIntentTarget & {
  active: boolean;
  status: NavigationIntentStatus;
  startedAt: number;
  clearReason: string;
};

/** 应用级 UI 状态 store，统一管理侧栏、语言、尺寸、路由加载和导航意图。 */
export const useAppStore = defineStore('app', () => {
  const sidebarStatus = useStorage('sidebarStatus', '1');
  const sidebar = reactive({
    opened: sidebarStatus.value ? !!+sidebarStatus.value : true,
    withoutAnimation: false,
    hide: false
  });
  const device = ref<string>('desktop');
  const size = useStorage<'large' | 'default' | 'small'>('size', 'default');
  const routeLoading = reactive<RouteLoadingState>({
    active: false,
    visible: false,
    targetFullPath: ''
  });
  const visualActiveRoute = reactive<VisualActiveRouteState>({
    active: false,
    path: '',
    fullPath: ''
  });
  let routeLoadingTimer: ReturnType<typeof setTimeout> | undefined;
  let navigationIntentTimer: ReturnType<typeof setTimeout> | undefined;
  // 超时只撤销视觉预反馈；真实导航锁的看门狗更短，顺序约束集中在 navigationTiming.ts。
  const navigationIntent = reactive<NavigationIntentState>({
    active: false,
    status: 'idle',
    path: '',
    fullPath: '',
    name: undefined,
    meta: {},
    matched: [],
    query: {},
    params: {},
    hash: '',
    startedAt: 0,
    clearReason: ''
  });

  // 语言
  const language = useStorage<LanguageEnum>('language', LanguageEnum.zh_CN);
  const languageObj = {
    [LanguageEnum.en_US]: enUS,
    [LanguageEnum.zh_CN]: zhCN
  };
  const locale = computed(() => {
    return languageObj[normalizeLanguage(language.value)];
  });

  /**
   * 清理导航意图超时保护，避免路由失败后 UI 长期停留在目标态。
   */
  const clearNavigationIntentTimer = (): void => {
    if (navigationIntentTimer) {
      clearTimeout(navigationIntentTimer);
      navigationIntentTimer = undefined;
    }
  };

  /**
   * 注册导航意图超时保护，超时后撤销 pending UI 并回到真实路由状态。
   */
  const scheduleNavigationIntentTimeout = (targetFullPath: string): void => {
    clearNavigationIntentTimer();
    navigationIntentTimer = setTimeout(() => {
      if (!navigationIntent.active || navigationIntent.fullPath !== targetFullPath) {
        return;
      }
      if (import.meta.env.DEV) {
        console.warn('[navigation intent] route switch timeout; pending state cleared.', {
          path: navigationIntent.path,
          fullPath: navigationIntent.fullPath,
          name: navigationIntent.name
        });
      }
      clearNavigationIntent('timeout');
      finishRouteLoading();
    }, navigationIntentTimeoutMs);
  };

  const clearRouteLoadingTimer = (): void => {
    if (routeLoadingTimer) {
      clearTimeout(routeLoadingTimer);
      routeLoadingTimer = undefined;
    }
  };

  /**
   * 开始一次路由加载反馈，按需显示内容区骨架。
   */
  const startRouteLoading = (targetFullPath: string, showFallback: boolean, delayMs: number): void => {
    clearRouteLoadingTimer();
    routeLoading.active = true;
    routeLoading.visible = false;
    routeLoading.targetFullPath = targetFullPath;
    if (!showFallback) {
      return;
    }
    if (delayMs <= 0) {
      routeLoading.visible = true;
      return;
    }
    routeLoadingTimer = setTimeout(() => {
      if (routeLoading.active && routeLoading.targetFullPath === targetFullPath) {
        routeLoading.visible = true;
      }
    }, delayMs);
  };

  /**
   * 结束当前路由加载反馈。
   */
  const finishRouteLoading = (): void => {
    clearRouteLoadingTimer();
    routeLoading.active = false;
    routeLoading.visible = false;
    routeLoading.targetFullPath = '';
  };

  /**
   * 先记录纯视觉选中路由，避免菜单颜色等待异步导航完成。
   */
  const setVisualActiveRoute = (path: string, fullPath: string): void => {
    visualActiveRoute.active = true;
    visualActiveRoute.path = path;
    visualActiveRoute.fullPath = fullPath || path;
  };

  /**
   * 记录用户已经指向的目标路由，让菜单、页签和内容区先响应交互。
   */
  const setNavigationIntent = (target: NavigationIntentTarget): void => {
    setVisualActiveRoute(target.path, target.fullPath);
    navigationIntent.active = true;
    navigationIntent.status = 'pending';
    navigationIntent.path = target.path;
    navigationIntent.fullPath = target.fullPath;
    navigationIntent.name = target.name;
    navigationIntent.meta = target.meta;
    navigationIntent.matched = target.matched;
    navigationIntent.query = target.query;
    navigationIntent.params = target.params;
    navigationIntent.hash = target.hash;
    navigationIntent.startedAt = Date.now();
    navigationIntent.clearReason = '';
    scheduleNavigationIntentTimeout(target.fullPath);
  };

  /**
   * 清理导航意图，让 UI 回到当前 Vue Router 已确认的真实路由。
   */
  const clearNavigationIntent = (reason: string): void => {
    clearNavigationIntentTimer();
    visualActiveRoute.active = false;
    visualActiveRoute.path = '';
    visualActiveRoute.fullPath = '';
    navigationIntent.active = false;
    navigationIntent.status = 'idle';
    navigationIntent.path = '';
    navigationIntent.fullPath = '';
    navigationIntent.name = undefined;
    navigationIntent.meta = {};
    navigationIntent.matched = [];
    navigationIntent.query = {};
    navigationIntent.params = {};
    navigationIntent.hash = '';
    navigationIntent.startedAt = 0;
    navigationIntent.clearReason = reason.trim();
  };

  const isRoutePending = computed(() => navigationIntent.active && navigationIntent.status === 'pending');
  const effectiveRoute = computed<NavigationIntentState | undefined>(() => {
    if (!isRoutePending.value) {
      return undefined;
    }
    return navigationIntent as unknown as NavigationIntentState;
  });
  const optimisticRoute = effectiveRoute;
  const effectiveActivePath = computed(() => {
    if (visualActiveRoute.active) {
      return visualActiveRoute.path;
    }
    if (!navigationIntent.active) {
      return '';
    }
    const activeMenu = navigationIntent.meta.activeMenu;
    return typeof activeMenu === 'string' && activeMenu ? activeMenu : navigationIntent.path;
  });
  const effectiveActiveFullPath = computed(() => {
    if (visualActiveRoute.active) {
      return visualActiveRoute.fullPath || visualActiveRoute.path;
    }
    if (!navigationIntent.active) {
      return '';
    }
    return navigationIntent.fullPath || navigationIntent.path;
  });
  const setOptimisticRoute = setNavigationIntent;
  const clearOptimisticRoute = clearNavigationIntent;

  /**
   * 切换侧边栏，并持久化展开状态供后续访问使用。
   */
  const toggleSideBar = (withoutAnimation: boolean) => {
    if (sidebar.hide) {
      return false;
    }

    sidebar.opened = !sidebar.opened;
    sidebar.withoutAnimation = withoutAnimation;
    if (sidebar.opened) {
      sidebarStatus.value = '1';
    } else {
      sidebarStatus.value = '0';
    }
  };

  /**
   * 按显式动画偏好关闭侧边栏。
   */
  const closeSideBar = ({ withoutAnimation }: SidebarCloseOptions): void => {
    sidebarStatus.value = '0';
    sidebar.opened = false;
    sidebar.withoutAnimation = withoutAnimation;
  };

  /**
   * 更新当前响应式设备类型。
   */
  const toggleDevice = (d: string): void => {
    device.value = d;
  };

  /**
   * 持久化 Element Plus 组件尺寸偏好。
   */
  const setSize = (s: 'large' | 'default' | 'small'): void => {
    size.value = s;
  };

  /**
   * 控制侧边栏是否因布局模式而隐藏。
   */
  const toggleSideBarHide = (status: boolean): void => {
    sidebar.hide = status;
  };

  /**
   * 持久化当前应用语言。
   */
  const changeLanguage = (val: LanguageEnum): void => {
    language.value = setI18nLanguage(val);
  };

  return {
    device,
    sidebar,
    routeLoading,
    visualActiveRoute,
    navigationIntent,
    optimisticRoute,
    effectiveRoute,
    effectiveActivePath,
    effectiveActiveFullPath,
    isRoutePending,
    language,
    locale,
    size,
    startRouteLoading,
    finishRouteLoading,
    setVisualActiveRoute,
    setNavigationIntent,
    clearNavigationIntent,
    setOptimisticRoute,
    clearOptimisticRoute,
    changeLanguage,
    toggleSideBar,
    closeSideBar,
    toggleDevice,
    setSize,
    toggleSideBarHide
  };
});
