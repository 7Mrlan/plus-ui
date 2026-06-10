<template>
  <div v-if="!item.hidden">
    <template
      v-if="
        hasOneShowingChild(item, item.children) &&
        (!onlyOneChild.children || onlyOneChild.noShowingChildren) &&
        !item.alwaysShow
      "
    >
      <app-link v-if="onlyOneChild.meta" :to="resolvePath(onlyOneChild.path, onlyOneChild.query)">
        <el-menu-item :index="resolvePath(onlyOneChild.path)" :class="{ 'submenu-title-noDropdown': !isNest }">
          <svg-icon :icon-class="resolveMenuIcon(onlyOneChild, item)" />
          <template #title>
            <span class="menu-title" :title="hasTitle(onlyOneChild.meta.title)">
              {{ translateRouteTitle(onlyOneChild.meta.title) }}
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
        <svg-icon :icon-class="resolveMenuIcon(item)" />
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
import { RouteRecordRaw } from 'vue-router';
import { getNormalPath } from '@/utils/platform';
import { useAppI18n } from '@/utils/i18n';
import { isExternal } from '@/utils/validate';
import AppLink from './Link.vue';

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

const onlyOneChild = ref<any>({});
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

const hasOneShowingChild = (parent: RouteRecordRaw, children?: RouteRecordRaw[]) => {
  if (!children) {
    children = [];
  }
  const showingChildren = children.filter(item => {
    if (item.hidden) {
      return false;
    }
    onlyOneChild.value = item;
    return true;
  });

  // When there is only one child router, the child router is displayed by default
  if (showingChildren.length === 1) {
    return true;
  }

  // Show parent if there are no child router to display
  if (showingChildren.length === 0) {
    onlyOneChild.value = { ...parent, path: '', noShowingChildren: true };
    return true;
  }

  return false;
};

const resolvePath = (routePath: string, routeQuery?: string): any => {
  if (isExternal(routePath)) {
    return routePath;
  }
  if (isExternal(props.basePath as string)) {
    return props.basePath;
  }
  if (routeQuery) {
    const query = JSON.parse(routeQuery);
    return {
      path: getNormalPath(props.basePath + '/' + routePath),
      query: query
    };
  }
  return getNormalPath(props.basePath + '/' + routePath);
};

const getRouteIcon = (route: RouteRecordRaw | undefined): string => {
  return getConfiguredRouteIcon(route) || 'form';
};

const resolveMenuIcon = (route: RouteRecordRaw | undefined, parent?: RouteRecordRaw): string => {
  return getConfiguredRouteIcon(route) || getConfiguredRouteIcon(parent) || 'form';
};

const hasTitle = (title: string | undefined): string => {
  if (!title || title.length <= 5) {
    return '';
  }
  return title;
};
</script>
