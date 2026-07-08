/** 预加载来源用于区分左侧菜单悬停和页签悬停，方便定位是哪类意图拉起了 chunk。 */
export type RoutePreloadSource = 'sidebar-menu' | 'tags-view';

type RoutePreloadEvent = 'scheduled' | 'cancelled' | 'skipped' | 'loaded' | 'failed';

/** 单次路由预加载意图的判定输入；只描述前端已知状态，不读取路由表以外的业务数据。 */
export interface RoutePreloadDecisionInput {
  /** 触发预加载的 UI 来源，用于执行不同的诊断统计。 */
  source: RoutePreloadSource;
  /** 目标路由路径；外链和空路径不能进入动态 import 预加载流程。 */
  path: string;
  /** 目标路由是否已经进入过 TagsView，生产环境只允许这类低风险再次预热。 */
  isVisited: boolean;
  /** 目标路由是否就是当前激活页，当前页预热不会扩大已加载页面集合。 */
  isActive: boolean;
}

/** 路由预加载诊断快照，供 CDP 脚本读取，不在业务界面或 console 中主动输出。 */
export interface RoutePreloadDiagnosticsEntry {
  /** 统计所属来源，便于把菜单扫过和页签 hover 的成本分开归因。 */
  source: RoutePreloadSource;
  /** 已进入调度队列的次数。 */
  scheduled: number;
  /** 调度后被后续交互取消的次数。 */
  cancelled: number;
  /** 因策略拒绝、路径无效或条件不足而跳过的次数。 */
  skipped: number;
  /** 动态 import 成功完成的次数。 */
  loaded: number;
  /** 动态 import 抛错或资源加载失败的次数。 */
  failed: number;
  /** 最近一次被记录的路径，只用于复现高峰值来源，不代表当前路由。 */
  lastPath: string;
}

declare global {
  interface Window {
    plusUiRoutePreloadDiagnostics?: () => RoutePreloadDiagnosticsEntry[];
  }
}

/** 预加载计数器是性能诊断状态，不参与业务渲染，避免为了观测引入响应式依赖。 */
const routePreloadDiagnostics: Record<RoutePreloadSource, RoutePreloadDiagnosticsEntry> = {
  'sidebar-menu': createDiagnosticsEntry('sidebar-menu'),
  'tags-view': createDiagnosticsEntry('tags-view')
};

/** 为每个来源创建独立计数器，避免多个入口共享同一对象导致统计互相污染。 */
function createDiagnosticsEntry(source: RoutePreloadSource): RoutePreloadDiagnosticsEntry {
  // 每个字段显式初始化为 0，CDP 采样时可以直接做前后差值，不必处理 undefined。
  return {
    source,
    scheduled: 0,
    cancelled: 0,
    skipped: 0,
    loaded: 0,
    failed: 0,
    lastPath: ''
  };
}

/** 只允许站内路由进入预加载，防止外链、空字符串或协议地址被误交给 dynamic import。 */
function isInternalRoutePath(path: string): boolean {
  const normalizedPath = path.trim().toLowerCase();
  return normalizedPath !== '' && !normalizedPath.startsWith('http://') && !normalizedPath.startsWith('https://');
}

/**
 * 生产环境只预热已访问或当前激活的路由，避免鼠标扫过菜单时提前解析大量低频页面 chunk。
 */
export function shouldPreloadRouteOnIntent(input: RoutePreloadDecisionInput): boolean {
  if (!isInternalRoutePath(input.path)) {
    return false;
  }
  if (import.meta.env.DEV) {
    return true;
  }
  return input.isActive || input.isVisited;
}

/**
 * 预加载本身不输出 console；需要排查峰值时可在浏览器控制台读取该诊断函数。
 */
export function recordRoutePreloadEvent(source: RoutePreloadSource, event: RoutePreloadEvent, path: string): void {
  const entry = routePreloadDiagnostics[source];
  entry[event] += 1;
  entry.lastPath = path;
}

/** 返回预加载诊断快照副本，供浏览器控制台或 CDP 脚本读取，调用方不能修改内部计数器。 */
export function getRoutePreloadDiagnostics(): RoutePreloadDiagnosticsEntry[] {
  return Object.values(routePreloadDiagnostics).map(entry => ({ ...entry }));
}

/** 诊断入口默认只在开发态开启；生产态必须显式打开 localStorage 开关才暴露到 window。 */
function isRoutePreloadDiagnosticsEnabled(): boolean {
  return import.meta.env.DEV || (typeof window !== 'undefined' && window.localStorage.getItem('PLUS_UI_PERF_DIAGNOSTICS') === '1');
}

if (typeof window !== 'undefined' && isRoutePreloadDiagnosticsEnabled()) {
  window.plusUiRoutePreloadDiagnostics = getRoutePreloadDiagnostics;
}
