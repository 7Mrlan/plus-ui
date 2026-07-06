<template>
  <div v-if="!item.hidden">
    <template v-if="shouldShowSingleChild">
      <app-link v-if="singleMenuChild.meta" :to="resolveRouteTarget(singleMenuChild)">
        <el-menu-item
          :index="resolveMenuIndex(singleMenuChild)"
          :class="{ 'submenu-title-noDropdown': !isNest, 'is-optimistic-active': isMenuActive(singleMenuChild) }"
          @pointerenter="schedulePreloadMenuRoute(singleMenuChild)"
          @pointerleave="cancelScheduledMenuPreload"
          @pointerdown="cancelScheduledMenuPreload"
          @focus="schedulePreloadMenuRoute(singleMenuChild)"
        >
          <svg-icon v-if="!isNest" :icon-class="resolveMenuIcon(singleMenuChild, item)" />
          <template #title>
            <span class="menu-title" :title="resolveMenuTitleAttribute(singleMenuChild)">
              {{ resolveMenuTitle(singleMenuChild) }}
            </span>
          </template>
        </el-menu-item>
      </app-link>
    </template>

    <el-sub-menu
      v-else
      ref="subMenu"
      :index="resolvePath(item.path)"
      :popper-offset="isNest ? 4 : 12"
      :popper-class="popperClass"
      teleported
    >
      <template v-if="item.meta" #title>
        <svg-icon v-if="!isNest" :icon-class="resolveMenuIcon(item, undefined)" />
        <span class="menu-title" :title="resolveMenuTitleAttribute(item)">
          {{ resolveMenuTitle(item) }}
        </span>
      </template>

      <sidebar-item
        v-for="(child, index) in item.children"
        :key="child.path + index"
        :is-nest="true"
        :item="child"
        :popper-class="popperClass"
        :base-path="resolvePath(child.path)"
        class="nest-menu"
      />
    </el-sub-menu>
  </div>
</template>

<script setup lang="ts">
import type { LocationQueryRaw, RouteLocationRaw, RouteRecordRaw } from 'vue-router';
import { useAppStore } from '@/store/modules/app';
import { preloadRouteRecord } from '@/store/modules/permission';
import { useTagsViewStore } from '@/store/modules/tagsView';
import { useAppI18n } from '@/utils/i18n';
import { getNormalPath } from '@/utils/platform';
import { recordRoutePreloadEvent, shouldPreloadRouteOnIntent } from '@/utils/routePreloadPolicy';
import { isExternal } from '@/utils/validate';
import AppLink from './Link.vue';

type SidebarRouteRecord = RouteRecordRaw & {
  hidden?: boolean;
  alwaysShow?: boolean;
  noShowingChildren?: boolean;
  query?: string;
  children?: SidebarRouteRecord[];
};

const props = defineProps({
  item: {
    type: Object as PropType<RouteRecordRaw>,
    required: true
  },
  isNest: {
    type: Boolean,
    default: false
  },
  basePath: {
    type: String,
    default: ''
  },
  popperClass: {
    type: String,
    default: ''
  }
});

const { translateRouteTitle } = useAppI18n();
const route = useRoute();
const appStore = useAppStore();
const tagsViewStore = useTagsViewStore();
let preloadTimer: ReturnType<typeof setTimeout> | undefined;
let preloadTimerPath = '';

const iconAliases: Record<string, string> = {
  logininfor: 'logininfo',
  operlog: 'log'
};

const getConfiguredRouteIcon = (route: RouteRecordRaw | undefined): string => {
  const icon = route?.meta?.icon;
  if (typeof icon !== 'string') {
    return '';
  }
  const normalizedIcon = icon.trim();
  return normalizedIcon ? (iconAliases[normalizedIcon] ?? normalizedIcon) : '';
};

const visibleChildren = computed<SidebarRouteRecord[]>(() => {
  const children = props.item.children as SidebarRouteRecord[] | undefined;
  if (!children) {
    return [];
  }
  return children.filter(child => !child.hidden);
});

const singleMenuChild = computed<SidebarRouteRecord>(() => {
  if (visibleChildren.value.length === 1) {
    return visibleChildren.value[0];
  }
  return { ...(props.item as SidebarRouteRecord), path: '', noShowingChildren: true };
});

const shouldShowSingleChild = computed<boolean>(() => {
  if (visibleChildren.value.length > 1 || props.item.alwaysShow) {
    return false;
  }
  return !singleMenuChild.value.children || Boolean(singleMenuChild.value.noShowingChildren);
});

const resolvePath = (routePath: string): string => {
  if (isExternal(routePath)) {
    return routePath;
  }
  if (isExternal(props.basePath as string)) {
    return props.basePath;
  }
  return getNormalPath(props.basePath + '/' + routePath);
};

const resolveMenuIndex = (route: SidebarRouteRecord): string => {
  return resolvePath(route.path);
};

const currentActivePath = computed<string>(() => {
  if (appStore.effectiveActivePath) {
    return appStore.effectiveActivePath;
  }
  const activeMenu = route.meta.activeMenu;
  return typeof activeMenu === 'string' && activeMenu ? activeMenu : route.path;
});

const isMenuActive = (route: SidebarRouteRecord): boolean => {
  return resolveMenuIndex(route) === currentActivePath.value;
};

const normalizePreloadPath = (path: string | undefined): string => {
  if (!path) {
    return '';
  }
  return path.split(/[?#]/)[0] || '/';
};

const isVisitedMenuRoute = (menuRoute: SidebarRouteRecord): boolean => {
  const targetPath = normalizePreloadPath(resolvePath(menuRoute.path));
  return tagsViewStore.getVisitedViews().some(view => {
    return normalizePreloadPath(view.fullPath) === targetPath || normalizePreloadPath(view.path) === targetPath;
  });
};

const resolveRouteTarget = (route: SidebarRouteRecord): RouteLocationRaw => {
  const path = resolvePath(route.path);
  if (!route.query) {
    return path;
  }
  const query = JSON.parse(route.query) as LocationQueryRaw;
  return {
    path,
    query
  };
};

const cancelScheduledMenuPreload = (): void => {
  if (!preloadTimer) {
    return;
  }
  clearTimeout(preloadTimer);
  recordRoutePreloadEvent('sidebar-menu', 'cancelled', preloadTimerPath);
  preloadTimer = undefined;
  preloadTimerPath = '';
};

const preloadMenuRoute = (route: SidebarRouteRecord, path: string): void => {
  void preloadRouteRecord(route)
    .then(() => {
      recordRoutePreloadEvent('sidebar-menu', 'loaded', path);
    })
    .catch(error => {
      recordRoutePreloadEvent('sidebar-menu', 'failed', path);
      if (import.meta.env.DEV) {
        console.warn('[route preload] 菜单页面预加载失败', {
          path,
          name: route.name,
          error
        });
      }
    });
};

// 点击路径只取消预加载，不启动 chunk 加载，保证最后一次 pointerdown 能立即反馈。
const schedulePreloadMenuRoute = (route: SidebarRouteRecord): void => {
  cancelScheduledMenuPreload();
  const path = resolvePath(route.path);
  if (
    !shouldPreloadRouteOnIntent({
      source: 'sidebar-menu',
      path,
      isVisited: isVisitedMenuRoute(route),
      isActive: isMenuActive(route)
    })
  ) {
    recordRoutePreloadEvent('sidebar-menu', 'skipped', path);
    return;
  }
  recordRoutePreloadEvent('sidebar-menu', 'scheduled', path);
  preloadTimerPath = path;
  preloadTimer = setTimeout(() => {
    preloadTimer = undefined;
    preloadTimerPath = '';
    preloadMenuRoute(route, path);
  }, 160);
};

const resolveMenuIcon = (route: RouteRecordRaw | undefined, parent: RouteRecordRaw | undefined): string => {
  return getConfiguredRouteIcon(route) || getConfiguredRouteIcon(parent) || 'form';
};

const resolveMenuTitle = (route: RouteRecordRaw): string => {
  return translateRouteTitle(route.meta?.title, route.meta?.i18nKey);
};

const resolveMenuTitleAttribute = (route: RouteRecordRaw): string => {
  const title = resolveMenuTitle(route);
  if (!title || title.length <= 5) {
    return '';
  }
  return title;
};

onBeforeUnmount(() => {
  cancelScheduledMenuPreload();
});
</script>
