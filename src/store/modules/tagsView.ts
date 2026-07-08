import type { LocationQuery, RouteLocationNormalized, RouteMeta } from 'vue-router';
import { defineStore } from 'pinia';
import { ref } from 'vue';
import { useSettingsStore } from './settings';
import { t as translate } from '@/utils/i18n';

/** 页签持久化的固定 key，改名会导致旧用户刷新后丢失已恢复的非固定页签。 */
const PERSIST_KEY = 'tags-view-visited';
/** 开发态缓存跳过提示的去重集合，避免路由 churn 时同一原因刷屏并污染性能测试。 */
const reportedCacheSkipKeys = new Set<string>();

/** 写入 localStorage 的页签快照，只保留刷新恢复需要的可序列化字段。 */
type PersistedTagView = {
  /** 页签基础路径。 */
  path: string;
  /** 带 query/hash 的完整路径；旧缓存可能没有该字段。 */
  fullPath?: string;
  /** 路由名称，用于 keep-alive 缓存匹配。 */
  name?: string | symbol | null;
  /** 页签标题快照。 */
  title?: string;
  /** 路由查询参数快照。 */
  query?: LocationQuery;
  /** 路由元信息快照，包含 affix/noCache/title 等页签行为。 */
  meta?: RouteMeta;
};

/** 持久化输入允许运行时 route 类型里的可选 path，真正落盘前会过滤无 path 的异常快照。 */
type PersistableTagView = Omit<PersistedTagView, 'path'> & {
  path?: string;
};

/** 运行时页签对象，沿用 Vue Router route 结构并补充展示标题。 */
type TagView = RouteLocationNormalized & {
  /** 页签基础路径，关闭、匹配和跳转都会用它作为兜底。 */
  path: string;
  /** 带 query/hash 的完整路径，优先用于恢复筛选条件后的页面。 */
  fullPath: string;
  /** 路由名用于 keep-alive include 匹配，可能来自后端动态菜单。 */
  name: RouteLocationNormalized['name'];
  /** hash、query、params 保留路由恢复必要状态，但不携带 matched/component 引用。 */
  hash: string;
  query: RouteLocationNormalized['query'];
  params: RouteLocationNormalized['params'];
  /** meta 是页签标题、图标、缓存策略和外链地址的唯一配置来源。 */
  meta: RouteMeta;
  /** close-all 后不再需要路由匹配记录，保留它会让页签状态继续引用 route record 和组件闭包。 */
  matched: [];
  /** 页签跳转只依赖 path/fullPath，redirectedFrom 不参与恢复，固定清空以减小运行时快照。 */
  redirectedFrom: undefined;
  /** 页签展示标题，来源于 meta.title 或兜底值。 */
  title?: string;
};

/** 页签比较使用的最小字段，兼容旧缓存缺少 fullPath 的情况。 */
type TagViewMatchSource = {
  /** 路由基础路径。 */
  path?: string;
  /** 带 query/hash 的完整路径。 */
  fullPath?: string;
};

/** 读取当前设置中的页签持久化开关，避免 store 初始化时把 settings store 的状态固化为旧值。 */
const isPersistEnabled = () => {
  return useSettingsStore().tagsViewPersist;
};

/** 生成页签内部快照；title 兜底为 no-name，避免持久化数据缺标题后恢复出空标签。 */
const normalizeVisitedView = (view: RouteLocationNormalized): TagView => {
  // 页签只需要可恢复状态；matched/components 等路由内部引用必须在入库前切断。
  return {
    path: view.path,
    fullPath: view.fullPath || view.path,
    name: view.name,
    hash: view.hash || '',
    query: { ...view.query },
    params: { ...view.params },
    meta: { ...view.meta },
    matched: [],
    redirectedFrom: undefined,
    title: view.meta?.title || 'no-name'
  } as TagView;
};

/** 读取页签唯一匹配地址，优先使用 fullPath 保留查询参数。 */
const getTagViewMatchPath = (view: TagViewMatchSource): string => {
  return view.fullPath || view.path || '';
};

/** 判断两个页签是否指向同一个页面，兼容旧缓存缺少 fullPath 的情况。 */
const isSameTagView = (view: TagViewMatchSource, target: TagViewMatchSource): boolean => {
  const viewPath = getTagViewMatchPath(view);
  const targetPath = getTagViewMatchPath(target);
  return (
    Boolean(viewPath && targetPath && viewPath === targetPath) ||
    Boolean(view.path && target.path && view.path === target.path)
  );
};

/** 持久化非固定页签；affix 页签由路由配置恢复，写入本地缓存会导致重复。 */
const saveVisitedViews = (views: ReadonlyArray<PersistableTagView>) => {
  if (!isPersistEnabled()) {
    return;
  }

  // 固定页签由路由配置重新注入，持久化只保存用户运行期打开的业务页签。
  const payload: PersistedTagView[] = views
    .filter((view): view is PersistableTagView & { path: string } => Boolean(view.path) && !view.meta?.affix)
    .map(view => ({
      path: view.path,
      fullPath: view.fullPath,
      name: view.name,
      title: view.title || view.meta?.title || 'no-name',
      query: view.query,
      meta: view.meta
    }));

  localStorage.setItem(PERSIST_KEY, JSON.stringify(payload));
};

/** 从 localStorage 读取页签快照；坏数据直接清理，避免启动阶段反复抛 JSON 解析错误。 */
const loadVisitedViews = (): PersistedTagView[] => {
  const cache = localStorage.getItem(PERSIST_KEY);
  if (!cache) {
    return [];
  }

  try {
    return JSON.parse(cache) as PersistedTagView[];
  } catch {
    // 缓存结构损坏时立即清掉，避免每次启动都重复触发 JSON 解析异常。
    localStorage.removeItem(PERSIST_KEY);
    return [];
  }
};

/** 清理页签持久化缓存，关闭全部页签时必须同步删除本地快照。 */
const clearVisitedViews = () => {
  localStorage.removeItem(PERSIST_KEY);
};

/** 开发态去重提示无法进入 keep-alive 的页签，避免路由 churn 时同一问题刷爆 console。 */
const warnCacheSkip = (view: RouteLocationNormalized, reason: string): void => {
  if (!import.meta.env.DEV) {
    return;
  }
  const warningKey = `${view.fullPath || view.path}|${reason}`;
  if (reportedCacheSkipKeys.has(warningKey)) {
    return;
  }
  reportedCacheSkipKeys.add(warningKey);
  console.warn('[tags-view cache]', reason, {
    path: view.path,
    name: view.name,
    noCache: view.meta?.noCache
  });
};

/** 页签导航 store，维护 visited/cached/iframe 视图并同步 keep-alive 缓存边界。 */
export const useTagsViewStore = defineStore('tagsView', () => {
  const visitedViews = ref<RouteLocationNormalized[]>([]);
  const cachedViews = ref<string[]>([]);
  const iframeViews = ref<RouteLocationNormalized[]>([]);

  const getVisitedViews = (): RouteLocationNormalized[] => {
    return visitedViews.value as RouteLocationNormalized[];
  };
  const getIframeViews = (): RouteLocationNormalized[] => {
    return iframeViews.value as RouteLocationNormalized[];
  };
  const getCachedViews = (): string[] => {
    return cachedViews.value;
  };

  const addView = (view: RouteLocationNormalized) => {
    addVisitedView(view);
    addCachedView(view);
  };

  const addIframeView = (view: RouteLocationNormalized): void => {
    if (iframeViews.value.some(v => v.path === view.path)) return;
    iframeViews.value.push(normalizeVisitedView(view));
  };

  const delIframeView = (view: RouteLocationNormalized): Promise<RouteLocationNormalized[]> => {
    return new Promise(resolve => {
      iframeViews.value = iframeViews.value.filter(item => item.path !== view.path);
      resolve(iframeViews.value.slice() as RouteLocationNormalized[]);
    });
  };

  const retainIframeViews = (views: ReadonlyArray<TagViewMatchSource>): void => {
    iframeViews.value = iframeViews.value.filter(iframeView => views.some(view => isSameTagView(view, iframeView)));
  };

  const delAllIframeViews = (): Promise<RouteLocationNormalized[]> => {
    return new Promise(resolve => {
      iframeViews.value = [];
      resolve([]);
    });
  };

  const addVisitedView = (view: RouteLocationNormalized): void => {
    if (visitedViews.value.some(v => v.path === view.path)) return;
    visitedViews.value.push(normalizeVisitedView(view));
    saveVisitedViews(visitedViews.value);
  };

  const addAffixView = (view: RouteLocationNormalized): void => {
    if (visitedViews.value.some(v => v.path === view.path)) return;
    const insertIndex = visitedViews.value.findIndex(item => !item.meta?.affix);
    const normalizedView = normalizeVisitedView(view);
    if (insertIndex === -1) {
      visitedViews.value.push(normalizedView);
    } else {
      visitedViews.value.splice(insertIndex, 0, normalizedView);
    }
  };

  const loadPersistedViews = (): void => {
    loadVisitedViews().forEach(view => {
      if (visitedViews.value.some(item => item.path === view.path)) {
        return;
      }

      visitedViews.value.push({
        hash: '',
        matched: [],
        params: {},
        redirectedFrom: undefined,
        path: view.path,
        fullPath: view.fullPath || view.path,
        query: view.query || {},
        name: view.name || undefined,
        meta: view.meta || {},
        title: view.title || view.meta?.title || 'no-name'
      } as TagView);
    });
  };

  const delView = (
    view: RouteLocationNormalized
  ): Promise<{
    visitedViews: RouteLocationNormalized[];
    cachedViews: string[];
  }> => {
    return new Promise(resolve => {
      delVisitedView(view);
      delCachedView(view);
      delIframeView(view);
      resolve({
        visitedViews: visitedViews.value.slice() as RouteLocationNormalized[],
        cachedViews: [...cachedViews.value]
      });
    });
  };

  const delVisitedView = (view: RouteLocationNormalized): Promise<RouteLocationNormalized[]> => {
    return new Promise(resolve => {
      for (const [i, v] of visitedViews.value.entries()) {
        if (isSameTagView(v, view)) {
          visitedViews.value.splice(i, 1);
          break;
        }
      }
      saveVisitedViews(visitedViews.value);
      resolve(visitedViews.value.slice() as RouteLocationNormalized[]);
    });
  };

  const delCachedView = (view?: RouteLocationNormalized): Promise<string[]> => {
    let viewName = '';
    if (view) {
      viewName = view.name as string;
    }
    return new Promise(resolve => {
      const index = cachedViews.value.indexOf(viewName);
      index > -1 && cachedViews.value.splice(index, 1);
      resolve([...cachedViews.value]);
    });
  };

  const delOthersViews = (
    view: RouteLocationNormalized
  ): Promise<{
    visitedViews: RouteLocationNormalized[];
    cachedViews: string[];
  }> => {
    return new Promise(resolve => {
      delOthersVisitedViews(view);
      delOthersCachedViews(view);
      retainIframeViews(visitedViews.value);
      resolve({
        visitedViews: visitedViews.value.slice() as RouteLocationNormalized[],
        cachedViews: [...cachedViews.value]
      });
    });
  };

  const delOthersVisitedViews = (view: RouteLocationNormalized): Promise<RouteLocationNormalized[]> => {
    return new Promise(resolve => {
      visitedViews.value = visitedViews.value.filter(v => {
        return v.meta?.affix || v.path === view.path;
      });
      saveVisitedViews(visitedViews.value);
      resolve(visitedViews.value.slice() as RouteLocationNormalized[]);
    });
  };

  const delOthersCachedViews = (view: RouteLocationNormalized): Promise<string[]> => {
    const viewName = view.name as string;
    return new Promise(resolve => {
      const index = cachedViews.value.indexOf(viewName);
      if (index > -1) {
        cachedViews.value = cachedViews.value.slice(index, index + 1);
      } else {
        cachedViews.value = [];
      }
      resolve([...cachedViews.value]);
    });
  };

  const delAllViews = (): Promise<{
    visitedViews: RouteLocationNormalized[];
    cachedViews: string[];
  }> => {
    return new Promise(resolve => {
      delAllVisitedViews();
      delAllCachedViews();
      delAllIframeViews();
      resolve({
        visitedViews: visitedViews.value.slice() as RouteLocationNormalized[],
        cachedViews: [...cachedViews.value]
      });
    });
  };

  const delAllVisitedViews = (): Promise<RouteLocationNormalized[]> => {
    return new Promise(resolve => {
      visitedViews.value = visitedViews.value.filter(tag => tag.meta?.affix);
      clearVisitedViews();
      resolve(visitedViews.value.slice() as RouteLocationNormalized[]);
    });
  };

  const delAllCachedViews = (): Promise<string[]> => {
    return new Promise(resolve => {
      cachedViews.value = [];
      resolve([...cachedViews.value]);
    });
  };

  const updateVisitedView = (view: RouteLocationNormalized): void => {
    for (const [index, currentView] of visitedViews.value.entries()) {
      if (currentView.path === view.path) {
        visitedViews.value[index] = normalizeVisitedView(view);
        break;
      }
    }
    saveVisitedViews(visitedViews.value);
  };

  const delRightTags = (view: RouteLocationNormalized): Promise<RouteLocationNormalized[]> => {
    return new Promise(resolve => {
      const index = visitedViews.value.findIndex(v => v.path === view.path);
      if (index === -1) {
        resolve(visitedViews.value.slice() as RouteLocationNormalized[]);
        return;
      }
      visitedViews.value = visitedViews.value.filter((item, idx: number) => {
        if (idx <= index || (item.meta && item.meta.affix)) {
          return true;
        }
        const i = cachedViews.value.indexOf(item.name as string);
        if (i > -1) {
          cachedViews.value.splice(i, 1);
        }
        return false;
      });
      retainIframeViews(visitedViews.value);
      saveVisitedViews(visitedViews.value);
      resolve(visitedViews.value.slice() as RouteLocationNormalized[]);
    });
  };

  const delLeftTags = (view: RouteLocationNormalized): Promise<RouteLocationNormalized[]> => {
    return new Promise(resolve => {
      const index = visitedViews.value.findIndex(v => v.path === view.path);
      if (index === -1) {
        resolve(visitedViews.value.slice() as RouteLocationNormalized[]);
        return;
      }
      visitedViews.value = visitedViews.value.filter((item, idx: number) => {
        if (idx >= index || (item.meta && item.meta.affix)) {
          return true;
        }
        const i = cachedViews.value.indexOf(item.name as string);
        if (i > -1) {
          cachedViews.value.splice(i, 1);
        }
        return false;
      });
      retainIframeViews(visitedViews.value);
      saveVisitedViews(visitedViews.value);
      resolve(visitedViews.value.slice() as RouteLocationNormalized[]);
    });
  };

  const addCachedView = (view: RouteLocationNormalized): void => {
    const viewName = view.name as string;
    if (!viewName) {
      warnCacheSkip(view, translate('tagsView.cacheMissingName'));
      return;
    }
    if (cachedViews.value.includes(viewName)) return;
    if (!view.meta?.noCache) {
      cachedViews.value.push(viewName);
      return;
    }
    warnCacheSkip(view, translate('tagsView.cacheDisabledByNoCache'));
  };

  return {
    visitedViews,
    cachedViews,
    iframeViews,

    getVisitedViews,
    getIframeViews,
    getCachedViews,

    addVisitedView,
    addAffixView,
    addCachedView,
    delVisitedView,
    delCachedView,
    updateVisitedView,
    addView,
    delView,
    delAllViews,
    delAllVisitedViews,
    delAllCachedViews,
    delOthersViews,
    delRightTags,
    delLeftTags,
    addIframeView,
    delIframeView,
    loadPersistedViews
  };
});
