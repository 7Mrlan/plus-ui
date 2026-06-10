import type { RouteLocationMatched, RouteLocationNormalized, RouteLocationRaw } from 'vue-router';
import router from '@/router';
import { useTagsViewStore } from '@/store/modules/tagsView';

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
  /**
   * 关闭指定标签或当前标签，并跳转到最后剩余的标签页。
   */
  async closePage(
    obj?: RouteLocationNormalized
  ): Promise<{ visitedViews: RouteLocationNormalized[]; cachedViews: string[] } | any> {
    if (obj === undefined) {
      // prettier-ignore
      const { visitedViews } = await useTagsViewStore().delView(
				router.currentRoute.value,
			);
      const latestView = visitedViews.slice(-1)[0];
      if (latestView) {
        return router.push(latestView.fullPath);
      }
      return router.push('/');
    }
    return useTagsViewStore().delView(obj);
  },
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
