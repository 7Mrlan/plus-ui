<template>
  <div id="tags-view-container" class="tags-view-container">
    <span v-if="canScrollLeft" class="tags-nav-btn tags-nav-btn--left" @click="scrollLeft">
      <el-icon><ArrowLeft /></el-icon>
    </span>

    <scroll-pane ref="scrollPaneRef" class="tags-view-wrapper" @scroll="handleScroll" @update-arrows="updateArrowState">
      <router-link
        v-for="tag in visitedViews"
        :key="tag.fullPath || tag.path"
        :data-tag-key="tag.fullPath || tag.path"
        :class="{ active: isActive(tag), 'has-icon': tagsIcon, 'is-pending': isPendingTag(tag) }"
        :to="tag.fullPath || tag.path || '/'"
        class="tags-view-item"
        :style="activeStyle(tag)"
        @pointerenter="schedulePreloadTagRoute(tag)"
        @pointerleave="cancelScheduledTagPreload"
        @pointerdown="prepareTagNavigation(tag, $event)"
        @focus="schedulePreloadTagRoute(tag)"
        @click.capture="handleTagClick(tag, $event)"
        @mouseup.middle="!isAffix(tag) ? closeSelectedTag(tag) : undefined"
        @contextmenu.prevent="openMenu(tag, $event)"
      >
        <svg-icon v-if="tagsIcon && tag.meta && tag.meta.icon && tag.meta.icon !== '#'" :icon-class="tag.meta.icon" />
        <span class="tags-view-item-title">{{ resolveTagTitle(tag) }}</span>
        <span
          v-if="!isAffix(tag) && !isPendingTag(tag)"
          class="tags-view-close"
          :title="t('common.close')"
          :aria-label="t('common.close')"
          @pointerdown.stop
          @click.prevent.stop="closeSelectedTag(tag)"
        >
          <Close class="el-icon-close" style="width: 1em; height: 1em; vertical-align: middle" />
        </span>
      </router-link>
    </scroll-pane>

    <span v-if="canScrollRight" class="tags-nav-btn tags-nav-btn--right" @click="scrollRight">
      <el-icon><ArrowRight /></el-icon>
    </span>

    <el-dropdown class="tags-action-dropdown" trigger="click" placement="bottom-end" :persistent="false" @command="handleDropdownCommand">
      <span class="tags-action-btn">
        <el-icon><ArrowDown /></el-icon>
      </span>
      <template #dropdown>
        <el-dropdown-menu class="tags-dropdown-menu">
          <el-dropdown-item v-if="!isAffix(selectedDropdownTag)" command="close">
            {{ t('tagsView.closeCurrent') }}
          </el-dropdown-item>
          <el-dropdown-item command="closeOthers">{{ t('tagsView.closeOthers') }}</el-dropdown-item>
          <el-dropdown-item command="closeLeft" :disabled="isFirstView()">{{ t('tagsView.closeLeft') }}</el-dropdown-item>
          <el-dropdown-item command="closeRight" :disabled="isLastView()">{{ t('tagsView.closeRight') }}</el-dropdown-item>
          <el-dropdown-item command="closeAll">{{ t('tagsView.closeAll') }}</el-dropdown-item>
          <el-dropdown-item command="fullscreen" divided>
            <template v-if="!isFullscreen">
              <FullScreen />
              <span>{{ t('tagsView.fullscreen') }}</span>
            </template>
            <template v-else>
              <CloseBold />
              <span>{{ t('tagsView.exitFullscreen') }}</span>
            </template>
          </el-dropdown-item>
        </el-dropdown-menu>
      </template>
    </el-dropdown>

    <span class="tags-action-btn tags-refresh-btn" :title="t('common.refresh')" @click="refreshSelectedTag(selectedDropdownTag)">
      <el-icon><RefreshRight /></el-icon>
      <span>{{ t('common.refresh') }}</span>
    </span>

    <ul v-show="visible" :style="{ left: left + 'px', top: top + 'px' }" class="contextmenu">
      <li @click="refreshSelectedTag(selectedTag)">
        <RefreshRight style="width: 1em; height: 1em" />
        {{ t('tagsView.refresh') }}
      </li>
      <li v-if="!isAffix(selectedTag)" @click="closeSelectedTag(selectedTag)">
        <Close style="width: 1em; height: 1em" />
        {{ t('tagsView.closeCurrent') }}
      </li>
      <li @click="closeOthersTags">
        <CircleClose style="width: 1em; height: 1em" />
        {{ t('tagsView.closeOthers') }}
      </li>
      <li v-if="!isFirstView()" @click="closeLeftTags">
        <Back style="width: 1em; height: 1em" />
        {{ t('tagsView.closeLeft') }}
      </li>
      <li v-if="!isLastView()" @click="closeRightTags">
        <Right style="width: 1em; height: 1em" />
        {{ t('tagsView.closeRight') }}
      </li>
      <li @click="closeAllTags(selectedTag)">
        <CircleClose style="width: 1em; height: 1em" />
        {{ t('tagsView.closeAll') }}
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import type { RouteLocationNormalized, RouteRecordRaw } from 'vue-router';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Back,
  CircleClose,
  Close,
  CloseBold,
  FullScreen,
  RefreshRight,
  Right
} from '@element-plus/icons-vue';
import tab from '@/plugins/tab';
import { useAppStore } from '@/store/modules/app';
import { preloadRoutePath, usePermissionStore } from '@/store/modules/permission';
import { useSettingsStore } from '@/store/modules/settings';
import { useTagsViewStore } from '@/store/modules/tagsView';
import { useAppI18n } from '@/utils/i18n';
import { markNavigationIntent, navigateAfterVisualFeedback } from '@/utils/navigationIntent';
import { getNormalPath } from '@/utils/platform';
import { recordRoutePreloadEvent, shouldPreloadRouteOnIntent } from '@/utils/routePreloadPolicy';
import ScrollPane from './ScrollPane.vue';

const visible = ref(false);
const top = ref(0);
const left = ref(0);
const selectedTag = ref<RouteLocationNormalized>();
const affixTags = ref<RouteLocationNormalized[]>([]);
const canScrollLeft = ref(false);
const canScrollRight = ref(false);
const isFullscreen = ref(false);
const scrollPaneRef = ref<InstanceType<typeof ScrollPane>>();
const fullscreenModeClass = 'tags-fullscreen-mode';
let tagPreloadTimer: ReturnType<typeof setTimeout> | undefined;
let tagPreloadTimerPath = '';

type VisitedRouteTag = RouteLocationNormalized & {
  title?: unknown;
};

const route = useRoute();
const appStore = useAppStore();
const settingsStore = useSettingsStore();
const permissionStore = usePermissionStore();
const tagsViewStore = useTagsViewStore();
const { t, translateRouteTitle } = useAppI18n();

const storedVisitedViews = computed(() => tagsViewStore.getVisitedViews());
const pendingRouteTag = computed<VisitedRouteTag | undefined>(() => {
  const pendingRoute = appStore.effectiveRoute;
  if (!pendingRoute || pendingRoute.meta?.link) {
    return undefined;
  }
  if (storedVisitedViews.value.some(tag => tag.path === pendingRoute.path)) {
    return undefined;
  }
  return {
    hash: pendingRoute.hash,
    matched: [],
    params: pendingRoute.params,
    query: pendingRoute.query,
    redirectedFrom: undefined,
    fullPath: pendingRoute.fullPath,
    path: pendingRoute.path,
    name: pendingRoute.name,
    meta: { ...pendingRoute.meta },
    title: pendingRoute.meta?.title || pendingRoute.name || pendingRoute.path
  } as VisitedRouteTag;
});
const visitedViews = computed(() => {
  if (!pendingRouteTag.value) {
    return storedVisitedViews.value;
  }
  return [...storedVisitedViews.value, pendingRouteTag.value];
});
const visitedViewKeys = computed(() => {
  return visitedViews.value.map(tag => tag.fullPath || tag.path).join('|');
});
const routes = computed(() => permissionStore.getRoutes());
const tagsIcon = computed(() => settingsStore.tagsIcon);
const activePath = computed(() => appStore.effectiveActivePath || route.path);
const activeFullPath = computed(() => appStore.effectiveActiveFullPath || route.fullPath || route.path);
const selectedDropdownTag = computed<RouteLocationNormalized | undefined>(() => {
  return visitedViews.value.find(tag => isActive(tag)) || selectedTag.value;
});

watch(route, () => {
  addTags();
  moveToCurrentTag();
});

watch(
  () => appStore.effectiveRoute?.fullPath,
  () => {
    moveToCurrentTag();
    updateArrowState();
  }
);

watch(visible, value => {
  if (value) {
    document.body.addEventListener('click', closeMenu);
  } else {
    document.body.removeEventListener('click', closeMenu);
  }
});

watch(visitedViewKeys, () => {
  nextTick(() => {
    updateArrowState();
  });
});

const isActive = (currentRoute: RouteLocationNormalized): boolean => {
  const tagFullPath = currentRoute.fullPath || currentRoute.path;
  return tagFullPath === activeFullPath.value;
};

const stringifyTitle = (value: unknown): string => {
  if (typeof value === 'string') {
    return value.trim();
  }
  if (value === null || typeof value === 'undefined') {
    return '';
  }
  return String(value).trim();
};

/**
 * 解析标签标题，避免国际化空结果或后端缺少标题时渲染成空标签。
 */
const resolveTagTitle = (tag: VisitedRouteTag): string => {
  const rawTitle = stringifyTitle(tag.title) || stringifyTitle(tag.meta?.title);
  const translatedTitle = translateRouteTitle(rawTitle, tag.meta?.i18nKey).trim();
  return translatedTitle || rawTitle || stringifyTitle(tag.name) || tag.path || tag.fullPath || '';
};

const activeStyle = (tag: RouteLocationNormalized) => {
  if (!isActive(tag)) return {};
  return {
    backgroundColor: 'var(--tags-view-active-bg)',
    borderColor: 'var(--tags-view-active-border-color)'
  };
};

const isAffix = (tag?: RouteLocationNormalized) => {
  return !!tag?.meta?.affix;
};

const isPendingTag = (tag: RouteLocationNormalized): boolean => {
  if (!pendingRouteTag.value) {
    return false;
  }
  return (pendingRouteTag.value.fullPath || pendingRouteTag.value.path) === (tag.fullPath || tag.path);
};

const getOperateTag = () => {
  return selectedTag.value?.fullPath ? selectedTag.value : selectedDropdownTag.value;
};

const isFirstView = () => {
  const tag = getOperateTag();
  if (!tag) {
    return false;
  }
  try {
    return tag.fullPath === '/index' || tag.fullPath === visitedViews.value[1]?.fullPath;
  } catch {
    return false;
  }
};

const isLastView = () => {
  const tag = getOperateTag();
  if (!tag) {
    return false;
  }
  try {
    return tag.fullPath === visitedViews.value[visitedViews.value.length - 1]?.fullPath;
  } catch {
    return false;
  }
};

const filterAffixTags = (routeList: RouteRecordRaw[], basePath = '') => {
  let tags: RouteLocationNormalized[] = [];
  routeList.forEach(item => {
    if (item.meta?.affix) {
      const tagPath = getNormalPath(basePath + '/' + item.path);
      tags.push({
        hash: '',
        matched: [],
        params: {},
        query: {},
        redirectedFrom: undefined,
        fullPath: tagPath,
        path: tagPath,
        name: item.name as string,
        meta: { ...item.meta },
        title: item.meta?.title || 'no-name'
      } as RouteLocationNormalized);
    }
    if (item.children) {
      const tempTags = filterAffixTags(item.children, item.path);
      if (tempTags.length >= 1) {
        tags = [...tags, ...tempTags];
      }
    }
  });
  return tags;
};

const initTags = () => {
  if (settingsStore.tagsViewPersist) {
    tagsViewStore.loadPersistedViews();
  }
  const tags = filterAffixTags(routes.value);
  affixTags.value = tags;
  for (const tag of tags) {
    if (tag.name) {
      tagsViewStore.addAffixView(tag);
    }
  }
};

const addTags = () => {
  if (typeof route.query.title === 'string') {
    route.meta.title = route.query.title;
  }
  if (route.name) {
    tagsViewStore.addView(route as RouteLocationNormalized);
  }
};

const normalizePreloadPath = (path: string | undefined): string => {
  if (!path) {
    return '';
  }
  return path.split(/[?#]/)[0] || '/';
};

const isVisitedTagRoute = (tag: RouteLocationNormalized): boolean => {
  const targetPath = normalizePreloadPath(tag.fullPath || tag.path);
  return storedVisitedViews.value.some(view => {
    return normalizePreloadPath(view.fullPath) === targetPath || normalizePreloadPath(view.path) === targetPath;
  });
};

const preloadTagRoute = (tag: RouteLocationNormalized): void => {
  const path = tag.fullPath || tag.path;
  if (!path) {
    return;
  }
  void preloadRoutePath(path, routes.value)
    .then(() => {
      recordRoutePreloadEvent('tags-view', 'loaded', path);
    })
    .catch(error => {
      recordRoutePreloadEvent('tags-view', 'failed', path);
      if (import.meta.env.DEV) {
        console.warn('[route preload] 页签页面预加载失败', {
          path,
          name: tag.name,
          error
        });
      }
    });
};

const cancelScheduledTagPreload = (): void => {
  if (!tagPreloadTimer) {
    return;
  }
  clearTimeout(tagPreloadTimer);
  recordRoutePreloadEvent('tags-view', 'cancelled', tagPreloadTimerPath);
  tagPreloadTimer = undefined;
  tagPreloadTimerPath = '';
};

const schedulePreloadTagRoute = (tag: RouteLocationNormalized): void => {
  cancelScheduledTagPreload();
  const path = tag.fullPath || tag.path;
  if (
    !path ||
    !shouldPreloadRouteOnIntent({
      source: 'tags-view',
      path,
      isVisited: isVisitedTagRoute(tag),
      isActive: isActive(tag)
    })
  ) {
    recordRoutePreloadEvent('tags-view', 'skipped', path || '');
    return;
  }
  recordRoutePreloadEvent('tags-view', 'scheduled', path);
  tagPreloadTimerPath = path;
  tagPreloadTimer = setTimeout(() => {
    tagPreloadTimer = undefined;
    tagPreloadTimerPath = '';
    preloadTagRoute(tag);
  }, 160);
};

const shouldHandlePrimaryNavigation = (event: PointerEvent | MouseEvent): boolean => {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
};

/**
 * 判断事件是否来自标签关闭按钮，避免父级 router-link 捕获阶段先触发导航。
 */
const isCloseControlEvent = (event: Event): boolean => {
  const target = event.target;
  return target instanceof HTMLElement && Boolean(target.closest('.tags-view-close'));
};

/**
 * 判断待关闭标签是否就是当前真实路由，关闭非当前标签时不应触发页面跳转。
 */
const isCurrentRouteTag = (tag: RouteLocationNormalized): boolean => {
  const tagFullPath = tag.fullPath || tag.path;
  const currentFullPath = route.fullPath || route.path;
  return tagFullPath === currentFullPath || tag.path === route.path;
};

const isSameTagView = (source: RouteLocationNormalized, target: RouteLocationNormalized): boolean => {
  const sourcePath = source.fullPath || source.path;
  const targetPath = target.fullPath || target.path;
  return Boolean(sourcePath && targetPath && sourcePath === targetPath) || source.path === target.path;
};

/**
 * 右键菜单会把操作目标保存在 selectedTag；批量关闭后必须确认该引用仍属于当前页签集合。
 */
const clearSelectedTagIfClosed = (views: RouteLocationNormalized[]): void => {
  if (!selectedTag.value) {
    return;
  }
  if (views.some(view => selectedTag.value && isSameTagView(view, selectedTag.value))) {
    return;
  }
  selectedTag.value = undefined;
  closeMenu();
};

/** close-all 后没有可继续操作的上下文菜单目标，主动清掉旧 route 快照。 */
const clearSelectedTag = (): void => {
  selectedTag.value = undefined;
  closeMenu();
};

const prepareTagNavigation = (tag: RouteLocationNormalized, event: PointerEvent | MouseEvent): void => {
  if (!shouldHandlePrimaryNavigation(event)) {
    return;
  }
  const path = tag.fullPath || tag.path;
  if (!path) {
    return;
  }
  cancelScheduledTagPreload();
  markNavigationIntent(path);
};

const handleTagClick = (tag: RouteLocationNormalized, event: MouseEvent): void => {
  if (isCloseControlEvent(event) || !shouldHandlePrimaryNavigation(event)) {
    return;
  }
  const path = tag.fullPath || tag.path;
  if (!path) {
    return;
  }
  event.preventDefault();
  cancelScheduledTagPreload();
  navigateAfterVisualFeedback(path, false);
};

const moveToCurrentTag = () => {
  nextTick(() => {
    for (const item of visitedViews.value) {
      if ((item.fullPath || item.path) === activeFullPath.value || item.path === activePath.value) {
        scrollPaneRef.value?.moveToTarget(item);
        if (!appStore.effectiveRoute && item.fullPath !== route.fullPath) {
          tagsViewStore.updateVisitedView(route as RouteLocationNormalized);
        }
        break;
      }
    }
  });
};

const refreshSelectedTag = (view?: RouteLocationNormalized) => {
  if (!view) {
    return;
  }
  tab.refreshPage(view);
  if (route.meta.link) {
    tagsViewStore.delIframeView(route as RouteLocationNormalized);
  }
};

const closeSelectedTag = (view?: RouteLocationNormalized) => {
  if (!view) {
    return;
  }
  tab.closePage(view).then(({ visitedViews }: { visitedViews: RouteLocationNormalized[] }) => {
    clearSelectedTagIfClosed(visitedViews);
    if (isCurrentRouteTag(view)) {
      toLastView(visitedViews, view);
    }
  });
};

const closeRightTags = () => {
  const tag = getOperateTag();
  if (!tag) {
    return;
  }
  tab.closeRightPage(tag).then((views: RouteLocationNormalized[]) => {
    clearSelectedTagIfClosed(views);
    if (!views.find(item => item.fullPath === route.fullPath)) {
      toLastView(views);
    }
  });
};

const closeLeftTags = () => {
  const tag = getOperateTag();
  if (!tag) {
    return;
  }
  tab.closeLeftPage(tag).then((views: RouteLocationNormalized[]) => {
    clearSelectedTagIfClosed(views);
    if (!views.find(item => item.fullPath === route.fullPath)) {
      toLastView(views);
    }
  });
};

const closeOthersTags = () => {
  const tag = getOperateTag();
  if (!tag) {
    return;
  }
  const target = tag.fullPath || tag.path || '/';
  navigateAfterVisualFeedback(target, false);
  tab.closeOtherPage(tag).then(({ visitedViews: views }: { visitedViews: RouteLocationNormalized[] }) => {
    clearSelectedTagIfClosed(views);
    moveToCurrentTag();
  });
};

const closeAllTags = (view?: RouteLocationNormalized) => {
  tab.closeAllPage().then(({ visitedViews: views }: { visitedViews: RouteLocationNormalized[] }) => {
    clearSelectedTag();
    if (affixTags.value.some(tag => tag.path === route.path)) {
      return;
    }
    toLastView(views, view);
  });
};

const toLastView = (views: RouteLocationNormalized[], view?: RouteLocationNormalized) => {
  const latestView = views.slice(-1)[0];
  if (latestView?.fullPath) {
    navigateAfterVisualFeedback(latestView.fullPath, false);
  } else if (view?.name === 'Dashboard' && view.fullPath) {
    const target = { path: '/redirect' + view.fullPath };
    navigateAfterVisualFeedback(target, true);
  } else {
    navigateAfterVisualFeedback('/', false);
  }
};

const scrollLeft = () => {
  if (!canScrollLeft.value) {
    return;
  }
  scrollPaneRef.value?.scrollToStart();
};

const scrollRight = () => {
  if (!canScrollRight.value) {
    return;
  }
  scrollPaneRef.value?.scrollToEnd();
};

const updateArrowState = () => {
  nextTick(() => {
    const state = scrollPaneRef.value?.getScrollState();
    canScrollLeft.value = !!state?.canLeft;
    canScrollRight.value = !!state?.canRight;
  });
};

const syncFullscreenLayout = () => {
  if (!isFullscreen.value) {
    return;
  }
  const mainContainer = document.querySelector('.main-container') as HTMLElement | null;
  const layoutHeader = mainContainer?.querySelector('.layout-header') as HTMLElement | null;
  if (!mainContainer || !layoutHeader) {
    return;
  }
  const headerHeight = Math.ceil(layoutHeader.getBoundingClientRect().height);
  mainContainer.style.setProperty('--tags-fullscreen-header-height', `${headerHeight}px`);
};

const enterFullscreenMode = async () => {
  const mainContainer = document.querySelector('.main-container') as HTMLElement | null;
  if (!mainContainer) {
    return;
  }
  document.body.classList.add(fullscreenModeClass);
  mainContainer.classList.add(fullscreenModeClass);
  isFullscreen.value = true;
  await nextTick();
  syncFullscreenLayout();
};

const exitFullscreenMode = () => {
  const mainContainer = document.querySelector('.main-container') as HTMLElement | null;
  document.body.classList.remove(fullscreenModeClass);
  mainContainer?.classList.remove(fullscreenModeClass);
  mainContainer?.style.removeProperty('--tags-fullscreen-header-height');
  document.querySelector<HTMLElement>('.tags-action-dropdown .tags-action-btn')?.blur();
  isFullscreen.value = false;
};

const toggleFullscreen = async () => {
  if (isFullscreen.value) {
    exitFullscreenMode();
    return;
  }
  await enterFullscreenMode();
};

const handleKeyDown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && isFullscreen.value) {
    exitFullscreenMode();
  }
};

const handleResize = () => {
  updateArrowState();
  syncFullscreenLayout();
};

const handleDropdownCommand = (command: string) => {
  const tag = selectedDropdownTag.value;
  if (!tag) {
    return;
  }
  selectedTag.value = tag;
  switch (command) {
    case 'fullscreen':
      toggleFullscreen();
      break;
    case 'close':
      closeSelectedTag(tag);
      break;
    case 'closeOthers':
      closeOthersTags();
      break;
    case 'closeLeft':
      closeLeftTags();
      break;
    case 'closeRight':
      closeRightTags();
      break;
    case 'closeAll':
      closeAllTags(tag);
      break;
    default:
      break;
  }
};

const openMenu = (tag: RouteLocationNormalized, e: MouseEvent) => {
  left.value = e.clientX;
  top.value = e.clientY;
  visible.value = true;
  selectedTag.value = tag;
};

const closeMenu = () => {
  visible.value = false;
};

const handleScroll = () => {
  closeMenu();
  updateArrowState();
};

onMounted(() => {
  initTags();
  addTags();
  updateArrowState();
  window.addEventListener('resize', handleResize);
  window.addEventListener('keydown', handleKeyDown);
});

onBeforeUnmount(() => {
  exitFullscreenMode();
  window.removeEventListener('resize', handleResize);
  window.removeEventListener('keydown', handleKeyDown);
  document.body.removeEventListener('click', closeMenu);
  cancelScheduledTagPreload();
});
</script>

<style lang="scss" scoped>
.tags-view-container {
  display: flex;
  align-items: flex-start;
  height: 38px;
  width: 100%;
  background-color: var(--app-surface-bg);
  border: 1px solid var(--app-surface-border);
  border-radius: var(--app-radius-md);
  box-shadow: var(--app-shadow-sm);

  $btn-width: 26px;
  $btn-hover-bg: var(--el-fill-color-light);
  $btn-hover-color: var(--el-text-color-primary);

  .tags-nav-btn {
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: $btn-width;
    height: 26px;
    margin-top: 4px;
    cursor: pointer;
    color: var(--app-text-muted);
    user-select: none;
    background-color: var(--app-surface-bg);
    border: 1px solid var(--app-surface-border);
    border-radius: var(--app-radius-md);
    transition:
      box-shadow 0.2s ease,
      transform 0.2s ease,
      border-color 0.2s ease,
      color 0.2s ease;

    &:hover:not(.disabled) {
      background: $btn-hover-bg;
      color: $btn-hover-color;
      border-color: var(--el-color-primary-light-5);
      box-shadow: var(--app-shadow-sm);
      transform: translateY(-1px);
    }
  }

  .tags-nav-btn--left {
    margin-left: 8px;
    margin-right: 4px;
  }

  .tags-nav-btn--right {
    margin-left: 4px;
    margin-right: 4px;
  }

  .tags-view-wrapper {
    flex: 1;
    min-width: 0;

    .tags-view-item {
      display: inline-flex;
      align-items: center;
      flex: 0 0 auto;
      position: relative;
      cursor: pointer;
      height: 26px;
      line-height: 25px;
      background-color: var(--app-surface-bg);
      border: 1px solid var(--app-surface-border);
      color: var(--el-text-color-regular);
      padding: 0 8px;
      font-size: 12px;
      margin-left: 5px;
      margin-top: 4px;
      border-radius: var(--app-radius-md);
      white-space: nowrap;
      transition: none;

      &:hover {
        background-color: var(--el-fill-color-light);
        color: var(--el-text-color-primary);
        border-color: var(--el-border-color);
      }

      &:focus {
        outline: none;
      }

      &:focus-visible {
        outline: 1px solid var(--app-accent-border);
        outline-offset: 1px;
      }

      &:first-of-type {
        margin-left: 10px;
      }

      &:last-of-type {
        margin-right: 10px;
      }

      &.active {
        background-color: var(--tags-view-active-bg);
        color: var(--tags-view-active-text, var(--el-color-white));
        border-color: var(--tags-view-active-border-color);

        &:hover {
          background-color: var(--tags-view-active-bg);
          color: var(--tags-view-active-text, var(--el-color-white));
          border-color: var(--tags-view-active-border-color);
        }

        &::before {
          content: '';
          background: var(--tags-view-active-dot, currentColor);
          display: inline-block;
          width: 8px;
          height: 8px;
          border-radius: 50%;
          position: relative;
          margin-right: 5px;
        }
      }
    }
  }

  .tags-view-item.active.has-icon::before {
    content: none !important;
  }

  .tags-view-item .svg-icon,
  .tags-view-item .el-icon-close {
    flex: 0 0 auto;
    color: currentColor;
    fill: currentColor;
  }

  .tags-view-item-title {
    display: inline-flex;
    align-items: center;
    flex: 0 0 auto;
    margin-left: 4px;
    margin-right: 3px;
    color: currentColor;
    white-space: nowrap;
  }

  .tags-view-close {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 auto;
    width: 16px;
    height: 16px;
    margin-left: 1px;
    border-radius: 50%;
    color: currentColor;
    background: transparent;
    transition:
      background-color 0.18s ease,
      color 0.18s ease,
      box-shadow 0.18s ease,
      transform 0.18s ease;

    &:hover {
      color: var(--el-color-danger);
      background: var(--el-color-danger-light-9);
      box-shadow: 0 0 0 1px var(--el-color-danger-light-7);
      transform: scale(1.06);
    }

    &:active {
      transform: scale(0.94);
    }
  }

  .tags-view-item.active .tags-view-close:hover {
    color: var(--tags-view-active-text, currentColor);
    background: var(--tags-view-active-close-hover-bg, rgba(255, 255, 255, 0.22));
    box-shadow: 0 0 0 1px var(--tags-view-active-close-hover-border, rgba(255, 255, 255, 0.34));
  }

  .tags-action-dropdown {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    margin-top: 4px;
    margin-left: 4px;
  }

  .tags-action-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    min-width: $btn-width;
    height: 26px;
    padding: 0 8px;
    cursor: pointer;
    color: var(--app-text-muted);
    user-select: none;
    background-color: var(--app-surface-bg);
    border: 1px solid var(--app-surface-border);
    border-radius: var(--app-radius-md);
    transition:
      box-shadow 0.2s ease,
      transform 0.2s ease,
      border-color 0.2s ease,
      color 0.2s ease;

      &:hover {
        background: var(--el-fill-color-light);
        color: $btn-hover-color;
        border-color: var(--el-border-color);
        box-shadow: var(--app-shadow-sm);
        transform: translateY(-1px);
      }
  }

  .tags-refresh-btn {
    width: auto;
    font-size: 12px;
    margin-top: 4px;
    margin-left: 8px;
    margin-right: 8px;
  }

  .contextmenu {
    margin: 0;
    background: var(--app-surface-bg);
    z-index: 3000;
    position: fixed;
    list-style-type: none;
    padding: 5px 0;
    border-radius: var(--app-radius-md);
    font-size: 12px;
    font-weight: 400;
    box-shadow: var(--app-shadow-md);

    li {
      margin: 0;
      padding: 7px 16px;
      cursor: pointer;

      &:hover {
        background: var(--el-fill-color-light);
      }
    }
  }
}
</style>

<style lang="scss">
.tags-view-wrapper {
  .tags-view-item {
    .el-icon-close {
      width: 12px !important;
      height: 12px !important;
      vertical-align: 2px;
      border-radius: 50%;
      text-align: center;
      pointer-events: none;
      transition: color 0.18s ease;
      transform-origin: 100% 50%;

      &:before {
        transform: scale(0.6);
        display: inline-block;
        vertical-align: -3px;
      }

      &:hover {
        background-color: transparent;
        color: currentColor;
      }
    }
  }
}

body.tags-fullscreen-mode {
  overflow: hidden;
}

body.tags-fullscreen-mode .drawer-bg,
body.tags-fullscreen-mode .sidebar-container,
body.tags-fullscreen-mode .navbar {
  display: none !important;
}

.main-container.tags-fullscreen-mode {
  position: fixed !important;
  inset: 0 !important;
  width: 100vw !important;
  height: 100vh !important;
  margin-left: 0 !important;
  z-index: 2000;
  overflow: hidden;
  background: var(--app-shell-bg);
}

.main-container.tags-fullscreen-mode .layout-header {
  gap: 0;
  padding: 12px 12px 0;
}

.main-container.tags-fullscreen-mode .layout-header.fixed-header {
  position: relative;
  top: 0;
  right: auto;
  width: auto !important;
}

.main-container.tags-fullscreen-mode .app-main,
.main-container.tags-fullscreen-mode .app-main.with-fixed-header,
.main-container.tags-fullscreen-mode .app-main.with-fixed-header.with-tags-view {
  height: calc(100vh - var(--tags-fullscreen-header-height, 50px));
  min-height: calc(100vh - var(--tags-fullscreen-header-height, 50px)) !important;
  padding-top: 12px !important;
  overflow: auto;
}
</style>
