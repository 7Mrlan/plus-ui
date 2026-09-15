<template>
  <main class="application-center-workspace" :aria-label="$t('app.applicationCenter.aria')">
    <div class="workspace-canvas">
      <el-alert
        v-if="errorMessage"
        class="application-center-alert"
        :closable="false"
        type="error"
        show-icon
        :title="errorMessage"
      />

      <section class="application-center-board" aria-labelledby="applicationCenterTitle">
        <h1 id="applicationCenterTitle">{{ $t('app.applicationCenter.title') }}</h1>

        <div class="application-center-categories" :aria-label="$t('app.applicationCenter.categoryFilterAria')">
          <button
            v-for="category in categories"
            :key="category.value"
            type="button"
            class="application-center-category"
            :class="{ 'is-active': activeCategory === category.value }"
            @click="selectCategory(category.value)"
          >
            {{ category.label }}
          </button>
        </div>

        <div v-loading="loading" class="application-center-grid">
          <button
            v-for="(app, index) in filteredApplications"
            :key="`application-center-${app.appId}`"
            type="button"
            class="application-center-card"
            :style="getApplicationCardStyle(app, index)"
            @click="openApplicationDetail(app)"
          >
            <application-logo :app="app" size="standard" />
            <span class="application-center-card__content">
              <span class="application-center-card__name">{{ app.appName || $t('app.workspace.unnamedApp') }}</span>
              <span class="application-center-card__desc">{{ getApplicationCardDescription(app) }}</span>
            </span>
            <el-icon class="application-center-card__arrow" aria-hidden="true"><ArrowRight /></el-icon>
          </button>
          <workspace-empty-state
            v-if="!loading && filteredApplications.length === 0"
            class="application-center-empty"
            :title="$t('app.applicationCenter.emptyTitle')"
            :description="$t('app.applicationCenter.emptyDescription')"
          />
        </div>
      </section>
    </div>

    <transition name="application-detail">
      <div
        v-if="selectedApplication"
        class="application-detail-layer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="applicationDetailTitle"
        @click.self="closeApplicationDetail"
      >
        <aside class="application-detail-panel">
          <header class="application-detail-panel__header">
            <strong id="applicationDetailTitle">{{ $t('app.applicationCenter.detailTitle') }}</strong>
            <button
              type="button"
              class="application-detail-icon-button"
              :aria-label="$t('app.applicationCenter.closeDetail')"
              @click="closeApplicationDetail"
            >
              <el-icon><Close /></el-icon>
            </button>
          </header>

          <section class="application-detail-hero">
            <application-logo :app="selectedApplication" size="standard" />
            <h2>{{ selectedApplication.appName || $t('app.workspace.unnamedApp') }}</h2>
            <p>{{ selectedCategoryLabel }}</p>
            <div class="application-detail-actions">
              <el-button
                class="application-detail-enter"
                type="primary"
                tag="a"
                :href="selectedLaunchHref || undefined"
                :target="selectedLaunchHref ? '_blank' : undefined"
                :rel="selectedLaunchHref ? 'noopener noreferrer' : undefined"
                :loading="!selectedLaunchHref && launching"
                @click="confirmLaunch"
              >
                {{ $t('app.applicationCenter.enter') }}
              </el-button>
              <button
                type="button"
                class="application-detail-favorite"
                :class="{ 'is-active': isSelectedFavorite }"
                :disabled="isFavoriteChanging(selectedApplication)"
                :aria-label="selectedFavoriteAriaLabel"
                @click="toggleFavorite(selectedApplication)"
              >
                <el-icon>
                  <StarFilled v-if="isSelectedFavorite" />
                  <Star v-else />
                </el-icon>
              </button>
            </div>
          </section>

          <dl class="application-detail-meta">
            <div>
              <dt>{{ $t('app.applicationCenter.category') }}</dt>
              <dd>{{ selectedCategoryLabel }}</dd>
            </div>
            <div>
              <dt>{{ $t('app.applicationCenter.permission') }}</dt>
              <dd class="is-success">{{ selectedPermissionText }}</dd>
            </div>
            <div>
              <dt>{{ $t('app.applicationCenter.lastUsed') }}</dt>
              <dd>{{ selectedVisitTime }}</dd>
            </div>
            <div>
              <dt>{{ $t('app.ssoApplication.field.appId') }}</dt>
              <dd>{{ selectedApplication.appId }}</dd>
            </div>
            <div class="application-detail-meta__content">
              <dt>{{ $t('app.ssoApplication.field.appDescription') }}</dt>
              <dd>{{ selectedApplicationDescription }}</dd>
            </div>
            <div class="application-detail-meta__content">
              <dt>{{ $t('app.ssoApplication.field.remark') }}</dt>
              <dd>{{ selectedRemark }}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </transition>
  </main>
</template>

<script setup name="SsoApplicationCenter" lang="ts">
import type { Ref } from 'vue';
import { ArrowRight, Close, Star, StarFilled } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';
import type { UserOAuthAppQuery, UserOAuthAppVO } from '@/api/sso/userOauthApp/types';
import type { CardDelayStyle, LogoStyle } from '@/views/workspace/types';
import { listFavoriteUserOAuthApps, listUserOAuthApps, setUserOAuthAppFavorite } from '@/api/sso/userOauthApp';
import ApplicationLogo from '@/components/ApplicationLogo/index.vue';
import { getApplicationLogoStyle } from '@/utils/applicationLogo';
import { useDict } from '@/utils/dict';
import { useAppI18n } from '@/utils/i18n';
import WorkspaceEmptyState from '@/views/workspace/components/WorkspaceEmptyState.vue';
import {
  dedupeApplications,
  formatVisitTime,
  getCardDelayStyle,
  getAppIdKey,
  getCategoryLabel,
  redirectToAuthorizeUrl,
  resolveApplicationAuthorizeUrl,
  tryResolveApplicationLaunchHref
} from '@/views/workspace/utils/applicationPresentation';
import {
  createFavoriteAppIds,
  createWorkspaceCategories,
  filterWorkspaceApplications
} from '@/views/workspace/utils/workspaceFilters';

/** `useDict` 返回的 OAuth 应用分类字典引用。 */
interface DictRefs {
  oauth_app_category: Ref<DictDataOption[]>;
}

const applicationPageSize = 500;
const allCategoryValue = '__all__';

const { oauth_app_category: oauthAppCategory } = toRefs(useDict('oauth_app_category')) as unknown as DictRefs;
const { t } = useAppI18n();
const loading = ref(false);
const launching = ref(false);
const errorMessage = ref('');
const allApplications = ref<UserOAuthAppVO[]>([]);
const favoriteApps = ref<UserOAuthAppVO[]>([]);
const activeCategory = ref(allCategoryValue);
const selectedApplication = ref<UserOAuthAppVO>();
const favoriteChangingIds = ref<Set<string>>(new Set<string>());

const categories = computed(() =>
  createWorkspaceCategories(allApplications.value, oauthAppCategory.value, allCategoryValue, {
    all: t('app.workspace.allCategory'),
    uncategorized: t('app.workspace.uncategorized')
  })
);
const filteredApplications = computed(() =>
  filterWorkspaceApplications(allApplications.value, activeCategory.value, allCategoryValue)
);
const favoriteAppIds = computed<Set<string>>(() => createFavoriteAppIds(favoriteApps.value));
const isSelectedFavorite = computed(() => {
  if (!selectedApplication.value) {
    return false;
  }
  return isFavoriteApp(selectedApplication.value);
});
const selectedCategoryLabel = computed(() => {
  return selectedApplication.value
    ? getCategoryLabel(selectedApplication.value.appCategory, oauthAppCategory.value, t('app.workspace.uncategorized'))
    : '-';
});
const selectedApplicationDescription = computed(() => {
  return getApplicationDetailText(selectedApplication.value?.appDescription);
});
const selectedRemark = computed(() => getApplicationDetailText(selectedApplication.value?.remark));
/** 将选中应用的最后访问时间统一格式化，并为空记录提供展示占位。 */
const selectedVisitTime = computed(() => {
  return selectedApplication.value
    ? formatVisitTime(selectedApplication.value.lastVisitTime, t('app.workspace.noVisitRecord'))
    : '-';
});
const selectedPermissionText = computed(() => {
  return selectedApplication.value ? getApplicationPermissionText(selectedApplication.value) : '-';
});
const selectedFavoriteAriaLabel = computed(() => {
  const appName = selectedApplication.value?.appName || t('app.workspace.unnamedApp');
  return t(isSelectedFavorite.value ? 'app.applicationCenter.unfavorite' : 'app.applicationCenter.favorite', {
    name: appName
  });
});
// 当前选中应用的跳转 href：包含 authorizeUrl 校验与前端 SSO 路由转换。
const selectedLaunchHref = computed(() =>
  selectedApplication.value ? tryResolveApplicationLaunchHref(selectedApplication.value) : ''
);

/** 应用卡片样式由入场延迟和品牌色 CSS 变量组合而成。 */
interface ApplicationCardStyle extends LogoStyle, CardDelayStyle {}

/** 创建应用中心列表查询参数，固定加载当前用户可访问应用。 */
function createApplicationCenterQuery(): UserOAuthAppQuery {
  return {
    pageNum: 1,
    pageSize: applicationPageSize
  };
}

/** 将未知异常转换为可直接展示的错误文案。 */
function normalizeErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}

/** 根据应用状态生成详情面板中的授权提示。 */
function getApplicationPermissionText(app: UserOAuthAppVO): string {
  if (!app.status || app.status === '0') {
    return t('app.applicationCenter.authorized');
  }
  return t('app.applicationCenter.unavailable');
}

/** 规范化应用详情字段，空值或纯空白内容统一展示占位符。 */
function getApplicationDetailText(value: string | null | undefined): string {
  return value?.trim() || '-';
}

/** 生成详情面板应用描述，后端未返回描述时使用分类作为说明。 */
function resolveApplicationDescription(app: UserOAuthAppVO): string {
  const description = app.appDescription?.trim();
  if (description) {
    return description;
  }
  return getCategoryLabel(app.appCategory, oauthAppCategory.value, t('app.workspace.uncategorized'));
}

/** 返回应用中心宫格卡片的说明文本。 */
function getApplicationCardDescription(app: UserOAuthAppVO): string {
  return resolveApplicationDescription(app);
}

/** 合并卡片入场动效和应用品牌色变量。 */
function getApplicationCardStyle(app: UserOAuthAppVO, index: number): ApplicationCardStyle {
  return {
    ...getCardDelayStyle(index),
    ...getApplicationLogoStyle(app)
  };
}

/** 从后端重新加载应用和收藏数据。 */
async function refreshApplications(): Promise<void> {
  const [applicationResponse, favoriteRows] = await Promise.all([
    listUserOAuthApps(createApplicationCenterQuery()),
    listFavoriteUserOAuthApps()
  ]);
  allApplications.value = dedupeApplications(applicationResponse.data.rows);
  favoriteApps.value = dedupeApplications(favoriteRows);
}

/** 首次进入页面或手动重载时加载应用中心数据。 */
async function loadApplications(): Promise<void> {
  loading.value = true;
  errorMessage.value = '';
  try {
    await refreshApplications();
  } catch (error: unknown) {
    const message = normalizeErrorMessage(error);
    // 页面级错误保存在状态里，空状态和 toast 使用同一份可读文案。
    errorMessage.value = t('app.applicationCenter.loadFailed', { message });
    ElMessage.error(errorMessage.value);
  } finally {
    loading.value = false;
  }
}

/** 切换当前应用分类筛选。 */
function selectCategory(category: string): void {
  activeCategory.value = category;
}

/** 判断应用是否已被当前用户收藏。 */
function isFavoriteApp(app: UserOAuthAppVO): boolean {
  return favoriteAppIds.value.has(getAppIdKey(app)) || app.isFavorite === 1;
}

/** 判断应用收藏状态是否正在提交，避免重复点击。 */
function isFavoriteChanging(app: UserOAuthAppVO): boolean {
  return favoriteChangingIds.value.has(getAppIdKey(app));
}

/** 设置单个应用收藏提交状态。 */
function setFavoriteChanging(app: UserOAuthAppVO, changing: boolean): void {
  const nextIds = new Set(favoriteChangingIds.value);
  const appId = getAppIdKey(app);
  if (changing) {
    nextIds.add(appId);
  } else {
    nextIds.delete(appId);
  }
  favoriteChangingIds.value = nextIds;
}

/** 同步详情面板中的应用引用，保持收藏态和列表刷新后的数据一致。 */
function syncSelectedApplication(app: UserOAuthAppVO): void {
  if (!selectedApplication.value) {
    return;
  }
  if (getAppIdKey(selectedApplication.value) !== getAppIdKey(app)) {
    return;
  }
  const currentId = getAppIdKey(app);
  const refreshedApp = allApplications.value.find(item => getAppIdKey(item) === currentId);
  selectedApplication.value = refreshedApp || app;
}

/** 切换收藏状态，并在成功后刷新应用与收藏集合。 */
async function toggleFavorite(app: UserOAuthAppVO): Promise<void> {
  if (isFavoriteChanging(app)) {
    return;
  }
  setFavoriteChanging(app, true);
  try {
    // 收藏状态以服务端结果为准，提交成功后重载应用和收藏集合，避免本地乐观状态漂移。
    await setUserOAuthAppFavorite(app.appId, !isFavoriteApp(app));
    await refreshApplications();
    syncSelectedApplication(app);
  } catch (error: unknown) {
    ElMessage.error(t('app.applicationCenter.favoriteUpdateFailed', { message: normalizeErrorMessage(error) }));
  } finally {
    setFavoriteChanging(app, false);
  }
}

/** 打开应用详情确认面板。 */
function openApplicationDetail(app: UserOAuthAppVO): void {
  selectedApplication.value = app;
}

/** 关闭应用详情确认面板。 */
function closeApplicationDetail(): void {
  selectedApplication.value = undefined;
}

/** 读取当前选中应用，防止未选中时继续提交跳转。 */
function getSelectedApplication(): UserOAuthAppVO {
  if (!selectedApplication.value) {
    throw new Error(t('app.applicationCenter.selectApplicationRequired'));
  }
  return selectedApplication.value;
}

/**
 * 进入应用按钮点击处理。
 * 正常情况下已通过 el-button(tag="a") 的 target="_blank" 原生跳转；
 * 本函数仅在 authorizeUrl 缺失等异常场景阻止默认跳转并给出兜底错误提示。
 * 访问记录已改由后端授权跳转接口内部处理，前端不再单独调用 visit 接口。
 */
function confirmLaunch(event: MouseEvent): void {
  if (selectedLaunchHref.value) {
    return;
  }
  // 只有缺少可直接跳转地址时才阻止原生链接行为，并交给统一授权入口兜底。
  event.preventDefault();
  launching.value = true;
  try {
    const app = getSelectedApplication();
    const authorizeUrl = resolveApplicationAuthorizeUrl(
      app,
      t('app.workspace.authorizeUrlMissing', { name: app.appName || app.appId })
    );
    redirectToAuthorizeUrl(authorizeUrl);
  } catch (error: unknown) {
    ElMessage.error(t('app.applicationCenter.launchFailed', { message: normalizeErrorMessage(error) }));
  } finally {
    launching.value = false;
  }
}

onMounted(() => {
  void loadApplications();
});
</script>

<style scoped lang="scss">
.application-center-workspace {
  --workspace-page-bg: #f5f5f7;
  --workspace-ink: #111827;
  --workspace-muted: #6b7280;
  --workspace-line: rgb(17 24 39 / 8%);
  --workspace-glass: rgb(255 255 255 / 72%);
  --workspace-accent: #007aff;
  --workspace-ease: cubic-bezier(0.23, 1, 0.32, 1);

  position: relative;
  flex: 1 1 auto;
  width: 100%;
  height: 100%;
  min-width: 0;
  overflow: auto;
  border-radius: 20px;
  background: #f5f7fb;
  color: var(--workspace-ink);
  scrollbar-width: thin;

  &::before {
    display: none;
  }
}

.workspace-canvas {
  position: relative;
  z-index: 1;
  display: block;
  width: 100%;
  min-height: 100%;
  margin: 0 auto;
  padding: 28px clamp(24px, 3vw, 48px) 40px;
}

.application-center-board {
  display: grid;
  align-content: start;
  gap: 18px;

  h1 {
    margin: 0;
    color: #0f2f74;
    font-size: 18px;
    font-weight: 760;
    line-height: 1.35;
  }
}

.application-center-categories {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.application-center-category {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 76px;
  min-height: 32px;
  padding: 0 18px;
  border: 0;
  border-radius: 999px;
  background: #eef4fb;
  color: #52637a;
  cursor: pointer;
  font-size: 13px;
  line-height: 1;
  transition: transform 0.18s var(--workspace-ease);

  &:focus-visible {
    background: #e5effd;
    color: #1e4cb3;
    outline: none;
  }

  &.is-active {
    background: #1d4db3;
    color: #fff;
    font-weight: 700;
    box-shadow: 0 10px 22px rgb(29 77 179 / 18%);
  }
}

.application-center-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 196px));
  align-items: start;
  justify-content: start;
  gap: 12px;
  min-height: 132px;
}

.application-center-card {
  --application-center-card-surface: rgb(255 255 255 / 94%);
  --application-center-card-hover-surface: #fff;
  --application-center-card-border: rgb(15 23 42 / 6%);
  --application-center-card-shadow: 0 2px 5px rgb(15 23 42 / 4%), 0 12px 18px -18px var(--app-logo-shadow);
  --application-center-card-hover-shadow: 0 12px 22px -14px var(--app-logo-shadow), 0 0 0 3px var(--app-logo-soft);
  --application-center-card-name: #1f2a44;
  --application-center-card-muted: #8793a8;
  --application-center-card-arrow: #9aa5b1;

  position: relative;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  column-gap: 12px;
  width: 196px;
  min-height: 96px;
  padding: 14px 12px;
  border: 1px solid var(--application-center-card-border);
  border-radius: 16px;
  background: var(--application-center-card-surface);
  box-shadow: var(--application-center-card-shadow);
  cursor: pointer;
  opacity: 0;
  text-align: left;
  transform: translateY(6px);
  animation: app-center-card-rise 0.24s var(--workspace-ease) forwards;
  animation-delay: var(--card-delay);
  transition:
    transform 0.18s var(--workspace-ease),
    border-color 0.18s var(--workspace-ease),
    box-shadow 0.18s var(--workspace-ease),
    background-color 0.18s var(--workspace-ease);

  &::before {
    position: absolute;
    top: 0;
    right: 16px;
    left: 16px;
    height: 3px;
    border-radius: 0 0 999px 999px;
    background: var(--app-logo-color);
    content: '';
    opacity: 0.72;
    transform: scaleX(0.72);
    transform-origin: center;
    transition:
      transform 0.18s var(--workspace-ease),
      opacity 0.18s var(--workspace-ease);
  }

  &:focus-visible {
    border-color: var(--app-logo-ring);
    box-shadow: var(--application-center-card-hover-shadow);
    outline: none;
  }
}

@media (hover: hover) and (pointer: fine) {
  .application-center-category:hover {
    background: #e5effd;
    color: #1e4cb3;
    transform: translateY(-1px);
  }

  .application-center-card:hover {
    border-color: var(--app-logo-ring);
    box-shadow: var(--application-center-card-hover-shadow);
    background: var(--application-center-card-hover-surface);
    transform: translateY(-3px);
  }

  .application-center-card:hover::before,
  .application-center-card:focus-visible::before {
    opacity: 1;
    transform: scaleX(1);
  }

  .application-center-card:hover .application-center-card__arrow,
  .application-center-card:focus-visible .application-center-card__arrow {
    opacity: 1;
    color: var(--app-logo-color);
    transform: translateX(2px);
  }
}

.application-center-card__content {
  display: grid;
  min-width: 0;
  gap: 5px;
}

.application-center-card__name,
.application-center-card__desc {
  display: block;
  width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.application-center-card__name {
  color: var(--application-center-card-name);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.35;
}

.application-center-card__desc {
  margin-top: 0;
  color: var(--application-center-card-muted);
  font-size: 11px;
  line-height: 1.35;
}

.application-center-card__arrow {
  color: var(--application-center-card-arrow);
  opacity: 0.55;
  transform: translateX(0);
  transition:
    opacity 0.18s var(--workspace-ease),
    transform 0.18s var(--workspace-ease);
}

.application-center-empty {
  grid-column: 1 / -1;
}

.application-center-alert {
  margin: -4px 0 0;
}

.application-detail-layer {
  position: fixed;
  z-index: 3000;
  inset: 0;
  display: flex;
  justify-content: flex-end;
  background: rgb(15 23 42 / 10%);
}

.application-detail-panel {
  display: flex;
  width: min(380px, 100vw);
  height: 100%;
  flex-direction: column;
  overflow-y: auto;
  border-left: 1px solid rgb(17 24 39 / 8%);
  background: #fff;
  box-shadow: -20px 0 44px rgb(15 23 42 / 10%);
}

.application-detail-panel__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 64px;
  padding: 0 16px;
  border-bottom: 1px solid rgb(17 24 39 / 8%);

  strong {
    color: #101828;
    font-size: 14px;
    font-weight: 760;
  }
}

.application-detail-icon-button,
.application-detail-favorite {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid transparent;
  background: transparent;
  cursor: pointer;
  transition:
    color 0.18s var(--workspace-ease),
    background 0.18s var(--workspace-ease),
    border-color 0.18s var(--workspace-ease),
    transform 0.18s var(--workspace-ease);

  &:hover,
  &:focus-visible {
    border-color: rgb(0 122 255 / 18%);
    background: rgb(0 122 255 / 9%);
    color: var(--workspace-accent);
    outline: none;
  }
}

.application-detail-icon-button {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  color: #667085;
}

.application-detail-hero {
  display: grid;
  justify-items: center;
  gap: 10px;
  padding: 28px 24px 20px;
  text-align: center;

  h2 {
    margin: 0;
    color: #101828;
    font-size: 18px;
    font-weight: 760;
    line-height: 1.35;
  }

  p {
    width: 100%;
    min-height: 18px;
    margin: 0;
    overflow: hidden;
    color: #667085;
    font-size: 12px;
    line-height: 1.5;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.application-detail-actions {
  display: grid;
  width: 100%;
  grid-template-columns: 1fr 34px;
  gap: 10px;
  margin-top: 6px;
}

.application-detail-enter {
  width: 100%;
}

.application-detail-favorite {
  width: 34px;
  height: 32px;
  border-radius: 6px;
  background: rgb(0 122 255 / 8%);
  color: var(--workspace-accent);

  &.is-active {
    color: var(--workspace-accent);
  }

  &:disabled {
    cursor: wait;
    opacity: 0.58;
  }
}

.application-detail-meta {
  display: grid;
  gap: 12px;
  margin: 12px 24px 0;

  div {
    display: grid;
    grid-template-columns: 82px 1fr;
    gap: 14px;
    min-height: 22px;
  }

  dt,
  dd {
    margin: 0;
    font-size: 12px;
    line-height: 1.6;
  }

  dt {
    color: #667085;
  }

  dd {
    overflow: hidden;
    color: #101828;
    text-align: right;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__content {
    align-items: start;

    dd {
      overflow: visible;
      text-align: left;
      text-overflow: clip;
      white-space: normal;
      overflow-wrap: anywhere;
    }
  }

  .is-success {
    color: #16a34a;
  }
}

.application-detail-enter-active,
.application-detail-leave-active {
  transition: opacity 0.18s var(--workspace-ease);

  .application-detail-panel {
    transition: transform 0.18s var(--workspace-ease);
  }
}

.application-detail-enter-from,
.application-detail-leave-to {
  opacity: 0;

  .application-detail-panel {
    transform: translateX(100%);
  }
}

@media (max-width: 1280px) {
  .workspace-card-grid--catalog {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 760px) {
  .application-center-workspace {
    border-radius: 12px;
  }

  .workspace-canvas {
    gap: 18px;
    padding: 16px;
  }

  .application-center-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .application-center-card {
    width: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .application-center-workspace *,
  .application-center-workspace *::before,
  .application-center-workspace *::after {
    animation-duration: 0.001ms !important;
    animation-iteration-count: 1 !important;
    scroll-behavior: auto !important;
    transition-duration: 0.001ms !important;
  }
}

:global(html.dark) .application-center-workspace {
  --workspace-page-bg: #0f172a;
  --workspace-ink: #f8fafc;
  --workspace-muted: #a6b1c2;
  --workspace-line: rgb(255 255 255 / 10%);
  --workspace-glass: rgb(15 23 42 / 64%);
  --workspace-accent: #0a84ff;

  background: #0f172a;
}

:global(html.dark) .application-center-card {
  --application-center-card-surface: #172033;
  --application-center-card-hover-surface: #1e293b;
  --application-center-card-border: rgb(148 163 184 / 16%);
  --application-center-card-shadow: 0 1px 2px rgb(0 0 0 / 18%);
  --application-center-card-hover-shadow: 0 8px 20px rgb(0 0 0 / 22%), 0 0 0 3px rgb(148 163 184 / 12%);
  --application-center-card-name: #f8fafc;
  --application-center-card-muted: #a6b1c2;
  --application-center-card-arrow: #94a3b8;
}

:global(html.dark) .application-detail-panel {
  border-left-color: rgb(255 255 255 / 10%);
  background: #111827;
}

:global(html.dark) .application-detail-panel__header {
  border-bottom-color: rgb(255 255 255 / 10%);

  strong {
    color: #f8fafc;
  }
}

:global(html.dark) .application-detail-hero h2,
:global(html.dark) .application-detail-meta dd {
  color: #f8fafc;
}

:global(html.dark) .application-detail-hero p,
:global(html.dark) .application-detail-meta dt {
  color: #a6b1c2;
}

@keyframes app-center-card-rise {
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
