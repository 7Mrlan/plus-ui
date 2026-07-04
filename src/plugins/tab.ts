import type { RouteLocationMatched, RouteLocationNormalized, RouteLocationRaw } from 'vue-router';
import router from '@/router';
import { useTagsViewStore } from '@/store/modules/tagsView';

/** 关闭指定页签后的 store 快照，供调用方继续判断剩余页签和 keep-alive 缓存。 */
interface TagsViewCloseResult {
  visitedViews: RouteLocationNormalized[];
  cachedViews: string[];
}

/** 无参关闭当前页会触发真实路由跳转，因此返回 Vue Router push 的结果类型。 */
type RouterPushResult = Awaited<ReturnType<typeof router.push>>;

/** 读取页签可跳转地址，优先保留查询参数和 hash。 */
const getViewTargetPath = (view: RouteLocationNormalized): string => {
  return view.fullPath || view.path || '/index';
};

/** 判断页签是否对应指定路由，优先按完整地址匹配，缺失时回退到路径。 */
const isSameTagView = (view: RouteLocationNormalized, route: RouteLocationNormalized): boolean => {
  const viewTarget = getViewTargetPath(view);
  const routeTarget = getViewTargetPath(route);
  return viewTarget === routeTarget || view.path === route.path;
};

/** 关闭当前页签后，优先跳转左侧最近页签，其次右侧页签，最后回首页。 */
const resolveNextViewAfterCurrentClosed = (
  visitedViews: RouteLocationNormalized[],
  currentIndex: number
): RouteLocationNormalized | undefined => {
  if (currentIndex > 0) {
    return visitedViews[currentIndex - 1];
  }
  if (currentIndex > -1) {
    return visitedViews[currentIndex];
  }
  return visitedViews.slice(-1)[0];
};

/**
 * 关闭指定标签，或关闭当前标签并跳转到相邻可用标签。
 *
 * @remarks
 * 无参调用来自页面内部“关闭当前页”，必须先根据当前页签位置计算下一个可访问标签，再删除当前视图。
 */
async function closePage(): Promise<RouterPushResult>;
async function closePage(obj: RouteLocationNormalized): Promise<TagsViewCloseResult>;
/** 实现无参关闭当前页和有参关闭指定页签两种调用形态，保持历史 `proxy.$tab.closePage` API 不变。 */
async function closePage(obj?: RouteLocationNormalized): Promise<TagsViewCloseResult | RouterPushResult> {
  const tagsViewStore = useTagsViewStore();
  if (obj === undefined) {
    const currentRoute = router.currentRoute.value;
    const currentIndex = tagsViewStore.getVisitedViews().findIndex(view => isSameTagView(view, currentRoute));
    const { visitedViews } = await tagsViewStore.delView(currentRoute);
    const nextView = resolveNextViewAfterCurrentClosed(visitedViews, currentIndex);
    return router.push(nextView ? getViewTargetPath(nextView) : '/index');
  }
  return tagsViewStore.delView(obj);
}

export default {
  /**
   * 通过重定向页刷新当前标签视图。
   */
  async refreshPage(obj?: RouteLocationNormalized): Promise<void> {
    const { path, query, matched } = router.currentRoute.value;
    // 当前已经在重定向页时避免重复刷新。
    if (path.startsWith('/redirect/')) {
      return Promise.resolve();
    }
    if (obj === undefined) {
      matched.forEach((m: RouteLocationMatched) => {
        if (m.components && m.components.default && m.components.default.name) {
          if (!['Layout', 'ParentView'].includes(m.components.default.name)) {
            obj = {
              name: m.components.default.name,
              path: path,
              query: query,
              matched: undefined,
              fullPath: undefined,
              hash: undefined,
              params: undefined,
              redirectedFrom: undefined,
              meta: undefined
            };
          }
        }
      });
    }
    let query1: undefined | {} = {};
    let path1: undefined | string = '';
    if (obj) {
      query1 = obj.query;
      path1 = obj.path;
    }
    await useTagsViewStore().delCachedView(obj);
    await router.replace({
      path: '/redirect' + path1,
      query: query1
    });
  },
  /**
   * 关闭当前标签页并打开指定路由。
   */
  closeOpenPage(obj: RouteLocationRaw): void {
    useTagsViewStore().delView(router.currentRoute.value);
    if (obj !== undefined) {
      router.push(obj);
    }
  },
  closePage,
  /**
   * 关闭所有已访问标签页。
   */
  closeAllPage() {
    return useTagsViewStore().delAllViews();
  },
  /**
   * 关闭指定路由或当前路由左侧的标签页。
   */
  closeLeftPage(obj?: RouteLocationNormalized) {
    return useTagsViewStore().delLeftTags(obj || router.currentRoute.value);
  },
  /**
   * 关闭指定路由或当前路由右侧的标签页。
   */
  closeRightPage(obj?: RouteLocationNormalized) {
    return useTagsViewStore().delRightTags(obj || router.currentRoute.value);
  },
  /**
   * 关闭除指定路由或当前路由外的所有标签页。
   */
  closeOtherPage(obj?: RouteLocationNormalized) {
    return useTagsViewStore().delOthersViews(obj || router.currentRoute.value);
  },
  /**
   * 将路由打开为标签页，并在查询参数中保留可选显示标题。
   */
  openPage(url: string, title?: string, query?: any) {
    const obj = { path: url, query: { ...query, title } };
    return router.push(obj);
  },
  /**
   * 更新已访问标签页的元数据。
   */
  updatePage(obj: RouteLocationNormalized) {
    return useTagsViewStore().updateVisitedView(obj);
  }
};
