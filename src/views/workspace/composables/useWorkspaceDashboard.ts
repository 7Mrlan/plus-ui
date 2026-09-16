import { ElMessage } from 'element-plus';
import { computed, ref, toRefs, type Ref } from 'vue';
import type { UserOAuthAppQuery, UserOAuthAppStatistics, UserOAuthAppVO } from '@/api/sso/userOauthApp/types';
import { useAppI18n } from '@/utils/i18n';
import {
  getUserOAuthAppStatistics,
  listFavoriteUserOAuthApps,
  listRecentUserOAuthApps,
  listUserOAuthApps,
  setUserOAuthAppFavorite
} from '@/api/sso/userOauthApp';
import { useDict } from '@/utils/dict';
import {
  dedupeApplications,
  getAppIdKey,
  redirectToAuthorizeUrl,
  resolveApplicationAuthorizeUrl
} from '../utils/applicationPresentation';
import {
  createFavoriteAppIds,
  createWorkspaceCategories,
  filterWorkspaceApplications
} from '../utils/workspaceFilters';
import { buildWorkspaceMetrics } from '../utils/workspaceMetrics';
import { useWorkspaceMetricAnimation } from './useWorkspaceMetricAnimation';

/** 工作台依赖的字典 ref 形态，useDict 返回的是响应式对象，需要在这里收窄字段名。 */
interface DictRefs {
  oauth_app_category: Ref<DictDataOption[]>;
}

const applicationPageSize = 200;
const recentLimit = 5;
const expandedRecentLimit = 20;
const allCategoryValue = '__all__';

/** 工作台一次性加载较大的应用页，避免首屏分类和收藏状态被分页截断。 */
const createDashboardQuery = (): UserOAuthAppQuery => ({
  pageNum: 1,
  pageSize: applicationPageSize
});

/** 将未知错误收敛为可插入 i18n 文案的文本，不在这里吞掉原始请求异常。 */
const normalizeErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
};

/**
 * 首页工作台状态入口，负责用户应用数据加载、访问记录和收藏切换。
 */
export function useWorkspaceDashboard() {
  // useDict 返回 reactive 字典集合，toRefs 后再断言成当前工作台实际消费的字典字段。
  const { oauth_app_category: oauthAppCategory } = toRefs(useDict('oauth_app_category')) as unknown as DictRefs;
  const { t } = useAppI18n();
  const loading = ref(false);
  const errorMessage = ref('');
  const allApplications = ref<UserOAuthAppVO[]>([]);
  const recentApps = ref<UserOAuthAppVO[]>([]);
  const favoriteApps = ref<UserOAuthAppVO[]>([]);
  const applicationTotal = ref(0);
  const statistics = ref<UserOAuthAppStatistics | null>(null);
  const activeCategory = ref(allCategoryValue);
  const recentExpanded = ref(false);
  const favoriteEditMode = ref(false);
  const favoriteChangingIds = ref<Set<string>>(new Set<string>());

  const favoriteAppIds = computed<Set<string>>(() => createFavoriteAppIds(favoriteApps.value));
  const visibleRecentApps = computed<UserOAuthAppVO[]>(() => {
    return recentExpanded.value ? recentApps.value : recentApps.value.slice(0, recentLimit);
  });
  const metrics = computed(() =>
    buildWorkspaceMetrics(
      {
        applicationTotal: statistics.value?.totalCount ?? 0,
        loadedApplicationCount: statistics.value?.onlineCount ?? 0,
        todayVisitCount: statistics.value?.todayVisitCount ?? 0
      },
      t
    )
  );
  const categories = computed(() =>
    createWorkspaceCategories(allApplications.value, oauthAppCategory.value, allCategoryValue, {
      all: t('app.workspace.allCategory'),
      uncategorized: t('app.workspace.uncategorized')
    })
  );
  const filteredApplications = computed(() =>
    filterWorkspaceApplications(allApplications.value, activeCategory.value, allCategoryValue)
  );
  const { animatedMetricValues, playMetricAnimation, stopMetricAnimation } = useWorkspaceMetricAnimation(metrics);

  /** 并行加载应用、最近访问和收藏列表；三份数据必须同一轮更新，避免卡片状态短暂不一致。 */
  const loadDashboard = async (): Promise<void> => {
    loading.value = true;
    errorMessage.value = '';
    try {
      // 四组首页数据必须等待同一轮返回后再写入，避免指标与应用列表短暂来自不同快照。
      const [applicationResponse, recentRows, favoriteRows, statsResponse] = await Promise.all([
        listUserOAuthApps(createDashboardQuery()),
        listRecentUserOAuthApps(expandedRecentLimit),
        listFavoriteUserOAuthApps(),
        getUserOAuthAppStatistics()
      ]);
      allApplications.value = dedupeApplications(applicationResponse.data.rows);
      applicationTotal.value = applicationResponse.data.total;
      recentApps.value = dedupeApplications(recentRows).slice(0, expandedRecentLimit);
      favoriteApps.value = dedupeApplications(favoriteRows);
      statistics.value = statsResponse.data;
      playMetricAnimation();
    } catch (error: unknown) {
      const message = normalizeErrorMessage(error);
      errorMessage.value = t('app.workspace.applicationLoadFailed', { message });
      ElMessage.error(errorMessage.value);
    } finally {
      loading.value = false;
    }
  };

  const selectCategory = (category: string): void => {
    activeCategory.value = category;
  };

  const toggleRecentExpanded = (): void => {
    recentExpanded.value = !recentExpanded.value;
  };

  const toggleFavoriteEditMode = (): void => {
    favoriteEditMode.value = !favoriteEditMode.value;
  };

  /** 判断应用是否已收藏，优先使用收藏列表集合，同时兼容列表接口自带状态。 */
  const isFavoriteApp = (app: UserOAuthAppVO): boolean => {
    return favoriteAppIds.value.has(getAppIdKey(app)) || app.isFavorite === 1;
  };

  /** 判断指定应用是否正在提交收藏变更，防止同一按钮重复点击。 */
  const isFavoriteChanging = (app: UserOAuthAppVO): boolean => {
    return favoriteChangingIds.value.has(getAppIdKey(app));
  };

  /** 更新收藏变更中的应用集合，使用新 Set 触发 Vue ref 依赖更新。 */
  const setFavoriteChanging = (app: UserOAuthAppVO, changing: boolean): void => {
    const nextIds = new Set(favoriteChangingIds.value);
    const appId = getAppIdKey(app);
    if (changing) {
      nextIds.add(appId);
    } else {
      nextIds.delete(appId);
    }
    favoriteChangingIds.value = nextIds;
  };

  /**
   * 应用卡片兜底启动逻辑。
   * 正常情况下卡片用 a 标签原生跳转，本函数仅在 authorizeUrl 缺失等异常场景被调用，用于错误提示。
   * 访问记录已改为由后端授权跳转接口处理，前端不再单独调用 visit 接口。
   */
  const launchApplication = (app: UserOAuthAppVO): void => {
    try {
      // 该函数只处理无法使用卡片原生链接的兜底路径，授权地址仍由统一解析器校验后跳转。
      const authorizeUrl = resolveApplicationAuthorizeUrl(
        app,
        t('app.workspace.authorizeUrlMissing', { name: app.appName || app.appId })
      );
      redirectToAuthorizeUrl(authorizeUrl);
    } catch (error: unknown) {
      ElMessage.error(t('app.workspace.launchFailed', { message: normalizeErrorMessage(error) }));
    }
  };

  /** 切换收藏状态并重新拉取列表，保证收藏区和全部应用区使用同一份后端结果。 */
  const toggleFavorite = async (app: UserOAuthAppVO): Promise<void> => {
    if (isFavoriteChanging(app)) {
      return;
    }
    // 先登记当前应用的提交状态，避免重复点击发出并发收藏请求。
    setFavoriteChanging(app, true);
    try {
      await setUserOAuthAppFavorite(app.appId, !isFavoriteApp(app));
      const [applicationResponse, favoriteRows, statsResponse] = await Promise.all([
        listUserOAuthApps(createDashboardQuery()),
        listFavoriteUserOAuthApps(),
        getUserOAuthAppStatistics()
      ]);
      allApplications.value = dedupeApplications(applicationResponse.data.rows);
      applicationTotal.value = applicationResponse.data.total;
      favoriteApps.value = dedupeApplications(favoriteRows);
      statistics.value = statsResponse.data;
      playMetricAnimation();
    } finally {
      setFavoriteChanging(app, false);
    }
  };

  return {
    loading,
    errorMessage,
    allApplications,
    recentApps,
    visibleRecentApps,
    favoriteApps,
    applicationTotal,
    activeCategory,
    recentExpanded,
    favoriteEditMode,
    animatedMetricValues,
    oauthAppCategory,
    metrics,
    categories,
    filteredApplications,
    loadDashboard,
    playMetricAnimation,
    stopMetricAnimation,
    selectCategory,
    toggleRecentExpanded,
    toggleFavoriteEditMode,
    isFavoriteApp,
    isFavoriteChanging,
    launchApplication,
    toggleFavorite
  };
}
