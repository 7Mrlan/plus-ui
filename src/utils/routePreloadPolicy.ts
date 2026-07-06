export type RoutePreloadSource = 'sidebar-menu' | 'tags-view';

type RoutePreloadEvent = 'scheduled' | 'cancelled' | 'skipped' | 'loaded' | 'failed';

export interface RoutePreloadDecisionInput {
  source: RoutePreloadSource;
  path: string;
  isVisited: boolean;
  isActive: boolean;
}

export interface RoutePreloadDiagnosticsEntry {
  source: RoutePreloadSource;
  scheduled: number;
  cancelled: number;
  skipped: number;
  loaded: number;
  failed: number;
  lastPath: string;
}

declare global {
  interface Window {
    plusUiRoutePreloadDiagnostics?: () => RoutePreloadDiagnosticsEntry[];
  }
}

const routePreloadDiagnostics: Record<RoutePreloadSource, RoutePreloadDiagnosticsEntry> = {
  'sidebar-menu': createDiagnosticsEntry('sidebar-menu'),
  'tags-view': createDiagnosticsEntry('tags-view')
};

function createDiagnosticsEntry(source: RoutePreloadSource): RoutePreloadDiagnosticsEntry {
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

export function getRoutePreloadDiagnostics(): RoutePreloadDiagnosticsEntry[] {
  return Object.values(routePreloadDiagnostics).map(entry => ({ ...entry }));
}

function isRoutePreloadDiagnosticsEnabled(): boolean {
  return import.meta.env.DEV || (typeof window !== 'undefined' && window.localStorage.getItem('PLUS_UI_PERF_DIAGNOSTICS') === '1');
}

if (typeof window !== 'undefined' && isRoutePreloadDiagnosticsEnabled()) {
  window.plusUiRoutePreloadDiagnostics = getRoutePreloadDiagnostics;
}
