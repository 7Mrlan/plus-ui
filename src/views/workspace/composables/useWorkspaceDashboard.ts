import { ElMessage } from 'element-plus';
import { computed, ref, toRefs, type Ref } from 'vue';
import type { UserOAuthAppQuery, UserOAuthAppVO } from '@/api/sso/userOauthApp/types';
import { useAppI18n } from '@/utils/i18n';
import {
  listFavoriteUserOAuthApps,
  listRecentUserOAuthApps,
  listUserOAuthApps,
  recordUserOAuthAppVisit,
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

interface DictRefs {
  oauth_app_category: Ref<DictDataOption[]>;
}

const applicationPageSize = 200;
const recentLimit = 5;
const expandedRecentLimit = 20;
const allCategoryValue = '__all__';

const createDashboardQuery = (): UserOAuthAppQuery => ({
  pageNum: 1,
  pageSize: applicationPageSize
});

const normalizeErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
};

const isToday = (value: string | null | undefined): boolean => {
  if (!value) {
    return false;
  }
  const visitDate = new Date(value);
  if (Number.isNaN(visitDate.getTime())) {
    return false;
  }
  const currentDate = new Date();
  return (
    visitDate.getFullYear() === currentDate.getFullYear() &&
    visitDate.getMonth() === currentDate.getMonth() &&
    visitDate.getDate() === currentDate.getDate()
  );
};

/**
 * AppOAuthUser 暂未提供今日访问独立字段，只能用今日最近访问记录上的 visitCount 做可用口径。
 */
const countTodayVisits = (apps: UserOAuthAppVO[]): number => {
  return apps.reduce((total, app) => {
    if (!isToday(app.lastVisitTime)) {
      return total;
    }
    return total + (app.visitCount ?? 0);
  }, 0);
};

/**
 * 首页工作台状态入口，负责用户应用数据加载、访问记录和收藏切换。
 */
export function useWorkspaceDashboard() {
  const { oauth_app_category: oauthAppCategory } = toRefs(useDict('oauth_app_category')) as unknown as DictRefs;
  const { t } = useAppI18n();
  const loading = ref(false);
  const errorMessage = ref('');
  const allApplications = ref<UserOAuthAppVO[]>([]);
  const recentApps = ref<UserOAuthAppVO[]>([]);
  const favoriteApps = ref<UserOAuthAppVO[]>([]);
  const applicationTotal = ref(0);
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
        applicationTotal: applicationTotal.value,
        loadedApplicationCount: allApplications.value.length,
        todayVisitCount: countTodayVisits(recentApps.value),
        pendingCount: 0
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

  const loadDashboard = async (): Promise<void> => {
    loading.value = true;
    errorMessage.value = '';
    try {
      const [applicationResponse, recentRows, favoriteRows] = await Promise.all([
        listUserOAuthApps(createDashboardQuery()),
        listRecentUserOAuthApps(expandedRecentLimit),
        listFavoriteUserOAuthApps()
      ]);
      allApplications.value = dedupeApplications(applicationResponse.data.rows);
      applicationTotal.value = applicationResponse.data.total;
      recentApps.value = dedupeApplications(recentRows).slice(0, expandedRecentLimit);
      favoriteApps.value = dedupeApplications(favoriteRows);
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

  const isFavoriteApp = (app: UserOAuthAppVO): boolean => {
    return favoriteAppIds.value.has(getAppIdKey(app)) || app.isFavorite === 1;
  };

  const isFavoriteChanging = (app: UserOAuthAppVO): boolean => {
    return favoriteChangingIds.value.has(getAppIdKey(app));
  };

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

  const launchApplication = async (app: UserOAuthAppVO): Promise<void> => {
    try {
      const authorizeUrl = resolveApplicationAuthorizeUrl(
        app,
        t('app.workspace.authorizeUrlMissing', { name: app.appName || app.appId })
      );
      await recordUserOAuthAppVisit(app.appId);
      redirectToAuthorizeUrl(authorizeUrl);
    } catch (error: unknown) {
      ElMessage.error(t('app.workspace.launchFailed', { message: normalizeErrorMessage(error) }));
    }
  };

  const toggleFavorite = async (app: UserOAuthAppVO): Promise<void> => {
    if (isFavoriteChanging(app)) {
      return;
    }
    setFavoriteChanging(app, true);
    try {
      await setUserOAuthAppFavorite(app.appId, !isFavoriteApp(app));
      const [applicationResponse, favoriteRows] = await Promise.all([
        listUserOAuthApps(createDashboardQuery()),
        listFavoriteUserOAuthApps()
      ]);
      allApplications.value = dedupeApplications(applicationResponse.data.rows);
      applicationTotal.value = applicationResponse.data.total;
      favoriteApps.value = dedupeApplications(favoriteRows);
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
