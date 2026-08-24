<template>
  <div class="layout-search-dialog">
    <el-dialog
      v-model="state.isShowSearch"
      width="760px"
      destroy-on-close
      append-to-body
      :show-close="false"
      @close="handleClose"
      @opened="onDialogOpened"
    >
      <div class="search-panel">
        <div class="search-input-shell">
          <el-icon class="search-input-icon"><Search /></el-icon>
          <el-input
            ref="searchInputRef"
            v-model="state.query"
            :placeholder="t('app.search.triggerPlaceholder')"
            size="large"
            @input="querySearch"
            @keydown="handleSearchKeydown"
          />
          <button type="button" class="search-close" :aria-label="t('app.aria.closeSearch')" @click="handleClose">
            <el-icon><Close /></el-icon>
          </button>
        </div>

        <el-alert
          v-if="state.loadError"
          class="search-error"
          :closable="false"
          type="error"
          show-icon
          :title="state.loadError"
        />

        <template v-if="!state.query">
          <section v-if="state.history.length > 0" class="search-assist-section" :aria-label="t('app.search.history')">
            <div class="search-assist-head">
              <h3>{{ t('app.search.history') }}</h3>
              <button type="button" @click="clearHistory">{{ t('app.common.clear') }}</button>
            </div>
            <div class="history-list">
              <button v-for="history in state.history" :key="history" type="button" @click="useHistory(history)">
                {{ history }}
              </button>
            </div>
          </section>

          <section class="search-assist-section" :aria-label="t('app.search.hotApps')">
            <div class="search-assist-head">
              <h3>{{ t('app.search.hotApps') }}</h3>
              <span>{{ t('app.search.recommendationCount', { count: quickOptions.length }) }}</span>
            </div>
            <div class="quick-list">
              <template v-for="(item, index) in quickOptions" :key="item.key">
                <a
                  v-if="item.kind === 'app' && item.launchHref"
                  class="quick-item"
                  :class="{ 'is-active': index === state.activeIndex }"
                  :href="item.launchHref"
                  target="_blank"
                  rel="noopener noreferrer"
                  @mouseenter="state.activeIndex = index"
                  @click="handleAppOptionClick(item)"
                >
                  <span class="quick-rank">{{ index + 1 }}</span>
                  <span class="quick-title">{{ item.title }}</span>
                  <span class="quick-type">{{ getSearchKindLabel(item.kind) }}</span>
                </a>
                <button
                  v-else
                  type="button"
                  class="quick-item"
                  :class="{ 'is-active': index === state.activeIndex }"
                  @mouseenter="state.activeIndex = index"
                  @click="handleSelect(item)"
                >
                  <span class="quick-rank">{{ index + 1 }}</span>
                  <span class="quick-title">{{ item.title }}</span>
                  <span class="quick-type">{{ getSearchKindLabel(item.kind) }}</span>
                </button>
              </template>
            </div>
          </section>
        </template>

        <template v-else>
          <div v-if="state.options.length > 0" class="result-count">
            {{ t('app.search.foundCount', { count: state.options.length }) }}
          </div>
          <el-scrollbar max-height="390px" wrap-class="layout-search-scrollbar">
            <div class="result-wrap">
              <template v-for="(item, index) in state.options" :key="item.key">
                <a
                  v-if="item.kind === 'app' && item.launchHref"
                  class="search-item"
                  :class="{ 'is-active': index === state.activeIndex }"
                  :href="item.launchHref"
                  target="_blank"
                  rel="noopener noreferrer"
                  @mouseenter="state.activeIndex = index"
                  @click="handleAppOptionClick(item)"
                >
                  <span class="search-item__icon" :class="`search-item__icon--${item.kind}`" :style="getOptionIconStyle(item)">
                    <img v-if="item.iconUrl" :src="item.iconUrl" alt="" />
                    <template v-else>{{ item.initials }}</template>
                  </span>
                  <span class="search-item__info">
                    <span class="menu-title" v-html="highlightText(item.title)"></span>
                    <span class="menu-path" v-html="highlightText(item.subtitle)"></span>
                  </span>
                  <span class="search-item__badge">{{ getSearchKindLabel(item.kind) }}</span>
                </a>
                <button
                  v-else
                  type="button"
                  class="search-item"
                  :class="{ 'is-active': index === state.activeIndex }"
                  @mouseenter="state.activeIndex = index"
                  @click="handleSelect(item)"
                >
                  <span class="search-item__icon" :class="`search-item__icon--${item.kind}`" :style="getOptionIconStyle(item)">
                    <img v-if="item.kind === 'app' && item.iconUrl" :src="item.iconUrl" alt="" />
                    <template v-else-if="item.kind === 'app'">{{ item.initials }}</template>
                    <svg-icon v-else-if="item.icon" :icon-class="item.icon" class-name="menu-icon" />
                    <el-icon v-else><MenuIcon /></el-icon>
                  </span>
                  <span class="search-item__info">
                    <span class="menu-title" v-html="highlightText(item.title)"></span>
                    <span class="menu-path" v-html="highlightText(item.subtitle)"></span>
                  </span>
                  <span class="search-item__badge">{{ getSearchKindLabel(item.kind) }}</span>
                </button>
              </template>

              <div v-if="state.options.length === 0" class="empty-state">
                <el-icon class="empty-icon"><Search /></el-icon>
                <p class="empty-text">{{ t('app.search.emptyText', { keyword: state.query }) }}</p>
                <p class="empty-tip">{{ t('app.search.emptyTip') }}</p>
              </div>
            </div>
          </el-scrollbar>
        </template>

        <div class="search-footer">
          <span class="shortcut-item">
            <kbd>↑</kbd>
            <kbd>↓</kbd>
            {{ t('app.search.shortcutSwitch') }}
          </span>
          <span class="shortcut-item">
            <kbd>{{ t('app.search.shortcutEnterKey') }}</kbd>
            {{ t('app.search.shortcutSelect') }}
          </span>
          <span class="shortcut-item">
            <kbd>{{ t('app.search.shortcutEscKey') }}</kbd>
            {{ t('app.search.shortcutClose') }}
          </span>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts" name="layoutBreadcrumbSearch">
import type { RouteRecordRaw } from 'vue-router';
import { Close, Menu as MenuIcon, Search } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';
import {
  listRecentUserOAuthApps,
  listUserOAuthApps
} from '@/api/sso/userOauthApp';
import type { UserOAuthAppQuery, UserOAuthAppVO } from '@/api/sso/userOauthApp/types';
import { usePermissionStore } from '@/store/modules/permission';
import { useAppI18n } from '@/utils/i18n';
import { getNormalPath } from '@/utils/platform';
import { getUploadDisplayBaseUrl, toUploadDisplayUrl } from '@/utils/upload';
import { isHttp } from '@/utils/validate';
import {
  redirectToAuthorizeUrl,
  resolveApplicationAuthorizeUrl,
  tryResolveApplicationLaunchHref
} from '@/views/workspace/utils/applicationPresentation';

interface FocusableInput {
  focus: () => void;
  blur: () => void;
}

type SearchKind = 'menu' | 'app';

interface SearchOption {
  key: string;
  kind: SearchKind;
  title: string;
  subtitle: string;
  icon: string;
  path?: string;
  query?: string;
  app?: UserOAuthAppVO;
  iconUrl?: string;
  initials?: string;
  color?: string;
  /** kind==='app' 时预计算的授权跳转 href；缺失时回退到 JS 兜底跳转。 */
  launchHref?: string;
}

interface SearchState {
  isShowSearch: boolean;
  query: string;
  menuList: SearchOption[];
  appList: UserOAuthAppVO[];
  recentApps: UserOAuthAppVO[];
  options: SearchOption[];
  history: string[];
  activeIndex: number;
  loadError: string;
}

type RouteWithSearchMeta = RouteRecordRaw & {
  hidden?: boolean;
  query?: string;
};

type OptionIconStyle = Record<'--search-icon-color', string>;

const router = useRouter();
const permissionStore = usePermissionStore();
const { t, translateRouteTitle } = useAppI18n();
const searchInputRef = ref<FocusableInput>();
const routes = computed(() => permissionStore.defaultRoutes);
const searchHistoryKey = 'sso-workspace-search-history';
const appSearchPageSize = 120;
const quickAppLimit = 4;

const state = reactive<SearchState>({
  isShowSearch: false,
  query: '',
  menuList: [],
  appList: [],
  recentApps: [],
  options: [],
  history: [],
  activeIndex: -1,
  loadError: ''
});

const quickOptions = computed<SearchOption[]>(() => {
  const appOptions = state.recentApps.slice(0, quickAppLimit).map(createAppOption);
  if (appOptions.length > 0) {
    return appOptions;
  }
  return state.menuList.slice(0, quickAppLimit);
});

const createAppSearchQuery = (): UserOAuthAppQuery => ({
  pageNum: 1,
  pageSize: appSearchPageSize
});

const normalizeErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
};

const getAppIdKey = (app: UserOAuthAppVO): string => String(app.appId);

const dedupeApplications = (apps: UserOAuthAppVO[]): UserOAuthAppVO[] => {
  return Array.from(
    apps
      .reduce<Map<string, UserOAuthAppVO>>((result, app) => {
        result.set(getAppIdKey(app), app);
        return result;
      }, new Map<string, UserOAuthAppVO>())
      .values()
  );
};

const readHistory = (): string[] => {
  const rawHistory = window.localStorage.getItem(searchHistoryKey);
  if (!rawHistory) {
    return [];
  }
  const payload = JSON.parse(rawHistory) as unknown;
  if (!Array.isArray(payload)) {
    throw new Error(`搜索历史结构错误: key=${searchHistoryKey}, value=${rawHistory}`);
  }
  return payload.filter((item): item is string => typeof item === 'string').slice(0, 6);
};

const writeHistory = (history: string[]): void => {
  window.localStorage.setItem(searchHistoryKey, JSON.stringify(history.slice(0, 6)));
};

const rememberSearch = (keyword: string): void => {
  const normalizedKeyword = keyword.trim();
  if (!normalizedKeyword) {
    return;
  }
  const nextHistory = [normalizedKeyword, ...state.history.filter(item => item !== normalizedKeyword)].slice(0, 6);
  state.history = nextHistory;
  writeHistory(nextHistory);
};

const clearHistory = (): void => {
  state.history = [];
  window.localStorage.removeItem(searchHistoryKey);
};

const buildSearchPool = (): void => {
  state.menuList = generateRoutes(routes.value as RouteRecordRaw[], '', []);
  if (!state.query) {
    state.options = [];
  }
};

const loadApplicationPool = async (): Promise<void> => {
  state.loadError = '';
  try {
    const [applicationResponse, recentRows] = await Promise.all([
      listUserOAuthApps(createAppSearchQuery()),
      listRecentUserOAuthApps(quickAppLimit)
    ]);
    state.appList = dedupeApplications(applicationResponse.data.rows);
    state.recentApps = dedupeApplications(recentRows);
  } catch (error: unknown) {
    state.loadError = t('app.search.applicationLoadFailed', { message: normalizeErrorMessage(error) });
    ElMessage.error(state.loadError);
  }
};

const openSearch = (): void => {
  state.query = '';
  state.activeIndex = -1;
  state.history = readHistory();
  buildSearchPool();
  state.isShowSearch = true;
  void loadApplicationPool();
};

const onDialogOpened = (): void => {
  nextTick(() => {
    searchInputRef.value?.focus();
  });
};

const handleClose = (): void => {
  searchInputRef.value?.blur();
  state.query = '';
  state.activeIndex = -1;
  state.options = [];
  state.isShowSearch = false;
};

const generateRoutes = (routeList: RouteRecordRaw[], basePath: string, prefixTitle: string[]): SearchOption[] => {
  let result: SearchOption[] = [];
  routeList.forEach(rawRoute => {
    const route = rawRoute as RouteWithSearchMeta;
    if (route.hidden) {
      return;
    }

    const currentPath = route.path?.startsWith('/') ? route.path : `/${route.path ?? ''}`;
    const path = !isHttp(route.path || '') ? getNormalPath(basePath + currentPath) : String(route.path || '');
    const title = route.meta?.title
      ? [...prefixTitle, translateRouteTitle(route.meta.title, route.meta.i18nKey)]
      : [...prefixTitle];
    if (route.meta?.title && route.redirect !== 'noRedirect') {
      result.push({
        key: `menu:${path}:${title.join('/')}`,
        kind: 'menu',
        title: title.join(' / '),
        subtitle: path,
        icon: String(route.meta?.icon || ''),
        path,
        query: route.query ? String(route.query) : undefined
      });
    }

    if (route.children?.length) {
      result = [...result, ...generateRoutes(route.children, path, title)];
    }
  });
  return result;
};

const getApplicationLogoText = (app: UserOAuthAppVO): string => {
  const name = (app.appName || String(app.appId) || 'APP').trim();
  const asciiLetters = name.match(/[a-zA-Z]/g);
  if (asciiLetters && asciiLetters.length >= 2) {
    return asciiLetters.slice(0, 2).join('').toUpperCase();
  }
  return name.slice(0, 1).toUpperCase();
};

const getApplicationLogoColor = (app: UserOAuthAppVO): string => {
  const seed = `${app.appId}-${app.appName}-${app.appCategory}`;
  const colors = ['#1769e8', '#0f8aa8', '#07875d', '#c86a05', '#3454d1', '#b4235c'];
  const colorIndex = seed.split('').reduce((total, char) => total + char.charCodeAt(0), 0) % colors.length;
  return colors[colorIndex];
};

const toApplicationIconDisplayUrl = (appIcon: string | null | undefined): string | undefined => {
  if (!appIcon) {
    return undefined;
  }
  return toUploadDisplayUrl(getUploadDisplayBaseUrl(), appIcon);
};

const createAppOption = (app: UserOAuthAppVO): SearchOption => ({
  key: `app:${app.appId}`,
  kind: 'app',
  title: app.appName || t('app.search.unnamedApp'),
  subtitle: app.appCategory || t('app.search.applicationCenter'),
  icon: '',
  app,
  iconUrl: toApplicationIconDisplayUrl(app.appIcon),
  initials: getApplicationLogoText(app),
  color: getApplicationLogoColor(app),
  launchHref: tryResolveApplicationLaunchHref(app)
});

const getOptionIconStyle = (item: SearchOption): OptionIconStyle => ({
  '--search-icon-color': item.color || '#1769e8'
});

const getSearchKindLabel = (kind: SearchKind): string => {
  return kind === 'app' ? t('app.search.app') : t('app.search.menu');
};

const querySearch = (query: string): void => {
  state.activeIndex = -1;
  const keyword = query.trim().toLowerCase();
  if (!keyword) {
    state.options = [];
    return;
  }

  const appOptions = state.appList
    .filter(app => {
      const appName = (app.appName || '').toLowerCase();
      const appCategory = (app.appCategory || '').toLowerCase();
      return appName.includes(keyword) || appCategory.includes(keyword);
    })
    .map(createAppOption);

  const menuOptions = state.menuList.filter(item => {
    return item.title.toLowerCase().includes(keyword) || item.subtitle.toLowerCase().includes(keyword);
  });
  state.options = [...appOptions, ...menuOptions].slice(0, 12);
};

const visibleOptions = (): SearchOption[] => {
  if (state.query) {
    return state.options;
  }
  return quickOptions.value;
};

const navigateResult = (direction: 'up' | 'down'): void => {
  const options = visibleOptions();
  if (!options.length) {
    return;
  }

  if (direction === 'up') {
    state.activeIndex = state.activeIndex <= 0 ? options.length - 1 : state.activeIndex - 1;
    return;
  }

  state.activeIndex = state.activeIndex >= options.length - 1 ? 0 : state.activeIndex + 1;
};

const handleSearchKeydown = (event: KeyboardEvent): void => {
  if (event.key === 'Escape') {
    event.preventDefault();
    handleClose();
    return;
  }
  if (event.key === 'ArrowUp') {
    event.preventDefault();
    navigateResult('up');
    return;
  }
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    navigateResult('down');
    return;
  }
  if (event.key === 'Enter') {
    event.preventDefault();
    void selectActiveResult();
  }
};

const selectActiveResult = async (): Promise<void> => {
  const options = visibleOptions();
  if (options.length === 0) {
    return;
  }
  const current = state.activeIndex >= 0 ? options[state.activeIndex] : options[0];
  await handleSelect(current);
};

const navigateMenu = async (item: SearchOption): Promise<void> => {
  if (!item.path) {
    throw new Error(`菜单搜索结果缺少 path: title=${item.title}`);
  }
  if (isHttp(item.path)) {
    const startIndex = item.path.indexOf('http');
    window.open(item.path.substring(startIndex), '_blank');
    return;
  }
  if (item.query) {
    try {
      await router.push({ path: item.path, query: JSON.parse(item.query) });
      return;
    } catch {
      await router.push(item.path);
      return;
    }
  }
  await router.push(item.path);
};

/**
 * 搜索结果中应用的兜底跳转。
 * 正常情况下通过 a 标签原生 target="_blank" 跳转（鼠标点击）；
 * 本函数用于键盘 Enter 选中或 href 缺失的兜底场景。
 * 访问记录已改由后端授权跳转接口内部处理，前端不再单独调用 visit 接口。
 */
const launchApplication = (item: SearchOption): void => {
  if (!item.app) {
    throw new Error(`应用搜索结果缺少 app: title=${item.title}`);
  }
  if (item.launchHref) {
    window.open(item.launchHref, '_blank', 'noopener,noreferrer');
    return;
  }
  const authorizeUrl = resolveApplicationAuthorizeUrl(
    item.app,
    t('app.workspace.authorizeUrlMissing', { name: item.app.appName || item.app.appId })
  );
  redirectToAuthorizeUrl(authorizeUrl);
};

/**
 * 搜索结果点击处理（鼠标点击或键盘选中）。
 * kind === 'app' 的结果在鼠标点击 a 标签时已原生跳转，这里只处理键盘 Enter 兜底和错误提示。
 */
const handleSelect = (item: SearchOption): void => {
  rememberSearch(item.title);
  try {
    if (item.kind === 'app') {
      launchApplication(item);
    } else {
      void navigateMenu(item);
    }
  } catch (error: unknown) {
    ElMessage.error(String(error instanceof Error ? error.message : error));
  }
  handleClose();
};

/**
 * 应用搜索项的 a 标签点击专用处理：不做跳转（a 标签原生已处理），仅记录搜索 + 关闭弹窗。
 * 防止与 a 标签原生跳转重复打开新标签页。
 */
const handleAppOptionClick = (item: SearchOption): void => {
  rememberSearch(item.title);
  handleClose();
};

const useHistory = (history: string): void => {
  state.query = history;
  querySearch(history);
};

const escapeHtml = (text: string): string => {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

const escapeRegExp = (value: string): string => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

const highlightText = (text: string): string => {
  const escapedText = escapeHtml(text);
  const keyword = state.query.trim();
  if (!keyword) {
    return escapedText;
  }
  const reg = new RegExp(`(${escapeRegExp(escapeHtml(keyword))})`, 'gi');
  return escapedText.replace(reg, '<span class="highlight">$1</span>');
};

watch(
  routes,
  () => {
    buildSearchPool();
  },
  { deep: true, immediate: true }
);

defineExpose({
  openSearch
});
</script>

<style lang="scss" scoped>
.layout-search-dialog {
  :deep(.el-overlay) {
    backdrop-filter: blur(8px);
  }

  :deep(.el-dialog) {
    overflow: hidden;
    border-radius: 18px;
    padding: 0;
  }

  :deep(.el-dialog__header) {
    display: none;
  }

  :deep(.el-dialog__body) {
    padding: 0;
  }

  :deep(.el-input__wrapper) {
    min-height: 52px;
    padding: 0;
    border: 0;
    border-radius: 0;
    background: transparent;
    box-shadow: none;
  }

  :deep(.el-input__inner) {
    color: var(--app-text-title);
    font-size: 15px;
  }

  :deep(.highlight) {
    border-radius: 4px;
    background: rgba(23, 105, 232, 0.12);
    color: var(--app-accent-strong);
    font-weight: 700;
  }
}

.search-panel {
  background: var(--app-surface-bg);
}

.search-input-shell {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 16px 16px 0;
  padding: 0 14px;
  border: 1px solid var(--app-accent-border);
  border-radius: 14px;
  background: var(--app-elevated-soft-bg);
  box-shadow: 0 12px 30px rgba(23, 105, 232, 0.1);
}

.search-input-icon {
  flex: 0 0 auto;
  color: var(--app-accent-strong);
  font-size: 22px;
}

.search-close {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: var(--app-text-muted);
  cursor: pointer;
  transition:
    background 0.18s ease,
    color 0.18s ease;

  .el-icon {
    font-size: 18px;
  }

  &:hover,
  &:focus-visible {
    background: rgba(23, 105, 232, 0.1);
    color: var(--app-accent-strong);
    outline: none;
  }
}

.search-error {
  margin: 12px 16px 0;
}

.search-assist-section {
  padding: 18px 20px;
  border-bottom: 1px solid var(--app-surface-border);
}

.search-assist-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;

  h3 {
    margin: 0;
    color: var(--app-text-title);
    font-size: 14px;
    font-weight: 700;
  }

  button,
  span {
    border: 0;
    background: transparent;
    color: var(--app-text-muted);
    font-size: 12px;
  }

  button {
    cursor: pointer;

    &:hover,
    &:focus-visible {
      color: var(--app-accent-strong);
      outline: none;
    }
  }
}

.history-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;

  button {
    min-height: 28px;
    padding: 0 12px;
    border: 1px solid rgba(23, 105, 232, 0.1);
    border-radius: 999px;
    background: rgba(23, 105, 232, 0.08);
    color: var(--app-accent-strong);
    cursor: pointer;
    font-size: 12px;
  }
}

.quick-list {
  display: grid;
  gap: 8px;
}

.quick-item {
  display: grid;
  grid-template-columns: 28px minmax(0, 1fr) auto;
  align-items: center;
  min-height: 38px;
  gap: 10px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: var(--app-text-title);
  cursor: pointer;
  text-align: left;
  text-decoration: none;

  &:link,
  &:visited,
  &:hover,
  &:active {
    color: var(--app-text-title);
    text-decoration: none;
  }

  &:hover,
  &:focus-visible,
  &.is-active {
    background: rgba(23, 105, 232, 0.08);
    outline: none;
  }
}

.quick-rank {
  color: var(--app-accent-strong);
  font-size: 13px;
  font-weight: 760;
  text-align: center;
}

.quick-title {
  overflow: hidden;
  font-size: 13px;
  font-weight: 650;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.quick-type {
  color: var(--app-text-muted);
  font-size: 12px;
}

.result-count {
  padding: 12px 22px 0;
  color: var(--app-text-muted);
  font-size: 12px;

  strong {
    color: var(--app-accent-strong);
    font-weight: 700;
  }
}

.result-wrap {
  min-height: 310px;
  padding: 10px 16px 14px;
}

.search-item {
  display: flex;
  align-items: center;
  width: 100%;
  min-height: 58px;
  gap: 12px;
  margin-bottom: 6px;
  padding: 10px 12px;
  border: 1px solid transparent;
  border-radius: 12px;
  background: transparent;
  color: inherit;
  cursor: pointer;
  text-align: left;
  text-decoration: none;
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease,
    transform 0.18s ease;

  &:link,
  &:visited,
  &:hover,
  &:active {
    color: inherit;
    text-decoration: none;
  }

  &:hover,
  &:focus-visible,
  &.is-active {
    border-color: rgba(23, 105, 232, 0.16);
    background: rgba(23, 105, 232, 0.08);
    outline: none;
    transform: translateY(-1px);
  }
}

.search-item__icon {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  overflow: hidden;
  border-radius: 10px;
  background: rgba(23, 105, 232, 0.1);
  color: var(--app-accent-strong);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .menu-icon,
  .el-icon {
    width: 20px;
    height: 20px;
    font-size: 20px;
  }
}

.search-item__icon--app {
  background: var(--search-icon-color);
  color: #fff;
  font-size: 13px;
  font-weight: 760;
}

.search-item__info {
  display: grid;
  flex: 1;
  min-width: 0;
  gap: 4px;
}

.menu-title,
.menu-path {
  overflow: hidden;
  line-height: 1.35;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.menu-title {
  color: var(--app-text-title);
  font-size: 14px;
  font-weight: 700;
}

.menu-path {
  color: var(--app-text-muted);
  font-size: 12px;
}

.search-item__badge {
  flex: 0 0 auto;
  padding: 4px 8px;
  border-radius: 999px;
  background: var(--app-elevated-soft-bg);
  color: var(--app-text-muted);
  font-size: 12px;
}

.empty-state {
  min-height: 280px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: var(--app-text-muted);
}

.empty-icon {
  margin-bottom: 14px;
  color: var(--app-text-muted);
  font-size: 42px;
}

.empty-text {
  margin: 0 0 6px;
  color: var(--app-text-title);
  font-size: 14px;

  strong {
    color: var(--app-accent-strong);
  }
}

.empty-tip {
  margin: 0;
  font-size: 12px;
}

.search-footer {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 12px 20px 16px;
  border-top: 1px solid var(--app-surface-border);
  color: var(--app-text-muted);
  font-size: 12px;
}

.shortcut-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

kbd {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 24px;
  height: 22px;
  padding: 0 6px;
  border: 1px solid var(--app-surface-border);
  border-radius: 6px;
  background: var(--app-elevated-soft-bg);
  color: var(--app-text-title);
  font-size: 11px;
  font-family: inherit;
  line-height: 1;
  box-shadow: inset 0 -1px 0 var(--app-surface-border);
}

@media (max-width: 760px) {
  .layout-search-dialog {
    :deep(.el-dialog) {
      width: calc(100vw - 24px) !important;
    }
  }

  .search-footer {
    flex-wrap: wrap;
    gap: 10px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .layout-search-dialog *,
  .layout-search-dialog *::before,
  .layout-search-dialog *::after {
    animation-duration: 0.001ms !important;
    animation-iteration-count: 1 !important;
    scroll-behavior: auto !important;
    transition-duration: 0.001ms !important;
  }
}
</style>
