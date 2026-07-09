import type { Ref } from 'vue';
import { computed, ref, shallowRef, watch } from 'vue';
import { useDebounceFn } from '@vueuse/core';
import type { UserOAuthAppQuery, UserOAuthAppVO } from '@/api/sso/userOauthApp/types';
import {
  listRecentUserOAuthApps,
  listUserOAuthApps,
  recordUserOAuthAppVisit
} from '@/api/sso/userOauthApp';
import router from '@/router';
import { getUploadDisplayBaseUrl } from '@/utils/upload';
import {
  dedupeApplications,
  formatVisitTime,
  getAppIdKey,
  getApplicationLogoStyle,
  getApplicationLogoText,
  getCategoryLabel,
  normalizeCategory,
  resolveApplicationAuthorizeUrl,
  toApplicationIconDisplayUrl
} from '@/views/workspace/utils/applicationPresentation';
import { createWorkspaceCategories } from '@/views/workspace/utils/workspaceFilters';
import type {
  ApplicationSwitchCardView,
  ApplicationSwitchCategory,
  ApplicationSwitchCategoryIcon,
  ApplicationSwitchLayoutMetrics,
  ApplicationSwitchToast,
  ApplicationSwitchToastTone
} from './types';

/** 应用快捷切换页的“全部”分类哨兵值，避免与后端真实分类混淆。 */
export const applicationSwitchAllCategoryValue = '__all__';

/** 应用快捷切换页虚拟网格的稳定尺寸，用于保持卡片布局和滚动测量一致。 */
export const applicationSwitchMetrics: ApplicationSwitchLayoutMetrics = {
  cardWidth: 198,
  cardHeight: 88,
  gap: 16,
  overscan: 8
};

const applicationSwitchPageSize = 5000;
const applicationSwitchRecentLimit = 6;
const applicationSwitchPrimaryCategoryLimit = 4;
const applicationIconBaseUrl = getUploadDisplayBaseUrl();

/** 独立应用切换页文案依赖，避免组合式函数直接绑定全局 i18n 实例。 */
interface ApplicationSwitchLabels {
  /** 全部分类名称。 */
  allCategory: string;
  /** 未分类名称。 */
  uncategorized: string;
  /** 未命名应用占位。 */
  unnamedApp: string;
  /** 无访问记录占位。 */
  noVisitRecord: string;
  /** 生成 authorizeUrl 缺失错误文案。 */
  authorizeUrlMissing: (name: string | number) => string;
  /** 应用加载失败文案。 */
  loadFailed: (message: string) => string;
  /** 应用启动失败文案。 */
  launchFailed: (message: string) => string;
}

/** 将未知异常转换为可展示文案。 */
function normalizeErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}

/** 生成用户头像占位缩写。 */
export function createApplicationSwitchUserInitials(name: string): string {
  const normalizedName = name.trim();
  const asciiLetters = normalizedName.match(/[a-zA-Z]/g);
  if (asciiLetters && asciiLetters.length >= 2) {
    return asciiLetters.slice(0, 2).join('').toUpperCase();
  }
  return (normalizedName.slice(0, 1) || 'U').toUpperCase();
}

/** 根据分类值和标签映射展示图标语义。 */
function resolveCategoryIcon(category: ApplicationSwitchCategory): ApplicationSwitchCategoryIcon {
  if (category.value === applicationSwitchAllCategoryValue) {
    return 'all';
  }
  const token = `${category.value} ${category.label}`.toLowerCase();
  if (token.includes('dev')) {
    return 'dev';
  }
  if (token.includes('office')) {
    return 'office';
  }
  return 'default';
}

/** 创建独立切换页列表查询参数。 */
function createApplicationQuery(): UserOAuthAppQuery {
  return {
    pageNum: 1,
    pageSize: applicationSwitchPageSize
  };
}

/** 根据后端应用关系生成稳定卡片视图模型。 */
function createApplicationCardView(
  app: UserOAuthAppVO,
  dictOptions: DictDataOption[],
  labels: ApplicationSwitchLabels
): ApplicationSwitchCardView {
  const categoryValue = normalizeCategory(app.appCategory);
  const categoryLabel = getCategoryLabel(app.appCategory, dictOptions, labels.uncategorized);
  const name = app.appName?.trim() || labels.unnamedApp;
  const description = app.appDescription?.trim() || categoryLabel;
  const appKey = app.appKey === null || app.appKey === undefined ? '' : String(app.appKey);
  return {
    key: getAppIdKey(app),
    app,
    name,
    description,
    recentCaption: formatVisitTime(app.lastVisitTime, labels.noVisitRecord),
    categoryValue,
    categoryLabel,
    iconUrl: toApplicationIconDisplayUrl(applicationIconBaseUrl, app.appIcon),
    logoText: getApplicationLogoText(app),
    logoStyle: getApplicationLogoStyle(app),
    searchText: [name, description, categoryLabel, appKey].join(' ').toLowerCase()
  };
}

/** 判断卡片是否匹配当前分类筛选。 */
function matchesCategory(card: ApplicationSwitchCardView, category: string): boolean {
  return category === applicationSwitchAllCategoryValue || card.categoryValue === category;
}

/** 应用快捷切换页的数据、筛选、启动跳转和轻量反馈状态。 */
export function useApplicationSwitch(labels: ApplicationSwitchLabels, oauthAppCategory: Ref<DictDataOption[]>) {
  const loading = ref(false);
  const launchingKey = ref<string>();
  const errorMessage = ref('');
  const rawSearchKeyword = ref('');
  const searchKeyword = ref('');
  const activeCategory = ref(applicationSwitchAllCategoryValue);
  const allApplications = shallowRef<UserOAuthAppVO[]>([]);
  const recentApplications = shallowRef<UserOAuthAppVO[]>([]);
  const allCards = shallowRef<ApplicationSwitchCardView[]>([]);
  const recentCards = shallowRef<ApplicationSwitchCardView[]>([]);
  const toastItems = shallowRef<ApplicationSwitchToast[]>([]);
  let toastSeed = 0;

  const commitSearchKeyword = useDebounceFn((value: string) => {
    searchKeyword.value = value.trim().toLowerCase();
  }, 80);

  watch(rawSearchKeyword, value => {
    void commitSearchKeyword(value);
  });

  watch(
    [allApplications, recentApplications, oauthAppCategory],
    ([applications, recentApps, dictOptions]) => {
      allCards.value = applications.map(app => createApplicationCardView(app, dictOptions, labels));
      recentCards.value = recentApps.map(app => createApplicationCardView(app, dictOptions, labels));
    },
    { immediate: true }
  );

  const categories = computed<ApplicationSwitchCategory[]>(() =>
    createWorkspaceCategories(allApplications.value, oauthAppCategory.value, applicationSwitchAllCategoryValue, {
      all: labels.allCategory,
      uncategorized: labels.uncategorized
    }).map(category => {
      const mappedCategory = category as ApplicationSwitchCategory;
      return {
        ...mappedCategory,
        icon: resolveCategoryIcon(mappedCategory)
      };
    })
  );
  const primaryCategories = computed(() => categories.value.slice(0, applicationSwitchPrimaryCategoryLimit));
  const overflowCategories = computed(() => categories.value.slice(applicationSwitchPrimaryCategoryLimit));
  const activeOverflowCategory = computed(() =>
    overflowCategories.value.find(category => category.value === activeCategory.value)
  );
  const filteredApplications = computed(() => {
    const keyword = searchKeyword.value;
    return allCards.value.filter(card => matchesCategory(card, activeCategory.value)).filter(card => {
      return !keyword || card.searchText.includes(keyword);
    });
  });
  const visibleRecentApplications = computed(() => {
    const keyword = searchKeyword.value;
    return recentCards.value
      .filter(card => matchesCategory(card, activeCategory.value))
      .filter(card => !keyword || card.searchText.includes(keyword))
      .slice(0, applicationSwitchRecentLimit);
  });
  const launchingCard = computed(() => {
    const key = launchingKey.value;
    if (!key) {
      return undefined;
    }
    return allCards.value.find(card => card.key === key) || recentCards.value.find(card => card.key === key);
  });

  /** 添加轻量 toast，并在短时间后自动移除。 */
  function pushToast(tone: ApplicationSwitchToastTone, message: string): void {
    const toast: ApplicationSwitchToast = {
      id: ++toastSeed,
      tone,
      message
    };
    toastItems.value = [...toastItems.value, toast];
    window.setTimeout(() => {
      toastItems.value = toastItems.value.filter(item => item.id !== toast.id);
    }, 3200);
  }

  /** 切换分类，保持即时响应，避免 View Transition 对大网格截图。 */
  function selectCategory(category: string): void {
    if (activeCategory.value === category) {
      return;
    }
    activeCategory.value = category;
  }

  /** 清空搜索输入和已提交筛选关键字。 */
  function clearSearch(): void {
    rawSearchKeyword.value = '';
    searchKeyword.value = '';
  }

  /** 从后端加载当前用户可访问应用和最近访问应用。 */
  async function loadApplications(): Promise<void> {
    loading.value = true;
    errorMessage.value = '';
    try {
      const [applicationResponse, recentRows] = await Promise.all([
        listUserOAuthApps(createApplicationQuery()),
        listRecentUserOAuthApps(applicationSwitchRecentLimit)
      ]);
      allApplications.value = dedupeApplications(applicationResponse.data.rows);
      recentApplications.value = dedupeApplications(recentRows);
    } catch (error: unknown) {
      const message = normalizeErrorMessage(error);
      errorMessage.value = labels.loadFailed(message);
      pushToast('error', errorMessage.value);
    } finally {
      loading.value = false;
    }
  }

  /** 记录访问并跳转到后端返回的授权入口，跳转成功后保持启动态直到页面离开。 */
  async function launchApplication(card: ApplicationSwitchCardView): Promise<void> {
    if (launchingKey.value) {
      return;
    }
    launchingKey.value = card.key;
    try {
      const authorizeUrl = resolveApplicationAuthorizeUrl(card.app, labels.authorizeUrlMissing(card.name));
      const currentHref = router.resolve(router.currentRoute.value.fullPath).href;
      window.history.pushState(window.history.state, '', currentHref);
      await recordUserOAuthAppVisit(card.app.appId);
      window.location.assign(authorizeUrl);
    } catch (error: unknown) {
      launchingKey.value = undefined;
      pushToast('error', labels.launchFailed(normalizeErrorMessage(error)));
    }
  }

  /** 跳转到完整项目首页，并保留当前独立页历史以支持浏览器后退返回。 */
  function backHome(): void {
    window.location.assign(router.resolve('/index').href);
  }

  /** 清理仅用于跳转过程的瞬时状态，供 BFCache 或浏览器后退恢复时调用。 */
  function resetLaunchState(): void {
    launchingKey.value = undefined;
  }

  return {
    loading,
    launchingKey,
    launchingCard,
    errorMessage,
    rawSearchKeyword,
    searchKeyword,
    activeCategory,
    primaryCategories,
    overflowCategories,
    activeOverflowCategory,
    filteredApplications,
    visibleRecentApplications,
    toastItems,
    metrics: applicationSwitchMetrics,
    clearSearch,
    selectCategory,
    loadApplications,
    launchApplication,
    backHome,
    resetLaunchState,
    pushToast
  };
}
