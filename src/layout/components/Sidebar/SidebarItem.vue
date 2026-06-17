<template>
  <div v-if="!item.hidden">
    <template
      v-if="shouldShowSingleChild"
    >
      <app-link v-if="singleMenuChild.meta" :to="resolveRouteTarget(singleMenuChild)">
        <el-menu-item
          :index="resolveMenuIndex(singleMenuChild)"
          :class="{ 'submenu-title-noDropdown': !isNest }"
          @pointerenter="preloadMenuRoute(singleMenuChild)"
          @pointerdown="preloadMenuRoute(singleMenuChild)"
          @focus="preloadMenuRoute(singleMenuChild)"
        >
          <svg-icon :icon-class="resolveMenuIcon(singleMenuChild, item)" />
          <template #title>
            <span class="menu-title" :title="hasTitle(singleMenuChild.meta.title)">
              {{ translateRouteTitle(singleMenuChild.meta.title) }}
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
        <svg-icon :icon-class="resolveMenuIcon(item, undefined)" />
        <span class="menu-title" :title="hasTitle(item.meta?.title)">{{ translateRouteTitle(item.meta?.title) }}</span>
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
import { preloadRouteRecord } from '@/store/modules/permission';
import { getNormalPath } from '@/utils/platform';
import { useAppI18n } from '@/utils/i18n';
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

const preloadMenuRoute = (route: SidebarRouteRecord): void => {
  void preloadRouteRecord(route).catch(error => {
    if (import.meta.env.DEV) {
      console.warn('[route preload] 菜单页面预加载失败', {
        path: resolvePath(route.path),
        name: route.name,
        error
      });
    }
  });
};

const resolveMenuIcon = (route: RouteRecordRaw | undefined, parent: RouteRecordRaw | undefined): string => {
  return getConfiguredRouteIcon(route) || getConfiguredRouteIcon(parent) || 'form';
};

const hasTitle = (title: string | undefined): string => {
  if (!title || title.length <= 5) {
    return '';
  }
  return title;
};
</script>
