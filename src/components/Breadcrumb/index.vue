<template>
  <el-breadcrumb class="app-breadcrumb" separator="/">
    <transition-group name="breadcrumb">
      <el-breadcrumb-item v-for="(item, index) in levelList" :key="item.path">
        <span v-if="item.redirect === 'noRedirect' || index == levelList.length - 1" class="no-redirect">
          {{ translateRouteTitle(item.meta?.title, item.meta?.i18nKey) }}
        </span>
        <a v-else @click.prevent="handleLink(item)">{{ translateRouteTitle(item.meta?.title, item.meta?.i18nKey) }}</a>
      </el-breadcrumb-item>
    </transition-group>
  </el-breadcrumb>
</template>

<script setup lang="ts">
import { RouteLocationMatched } from 'vue-router';
import { useAppStore } from '@/store/modules/app';
import { usePermissionStore } from '@/store/modules/permission';
import { useAppI18n } from '@/utils/i18n';
import { markNavigationIntent } from '@/utils/navigationIntent';

const route = useRoute();
const router = useRouter();
const appStore = useAppStore();
const permissionStore = usePermissionStore();
const { translateRouteTitle } = useAppI18n();
const levelList = ref<RouteLocationMatched[]>([]);

const getBreadcrumb = () => {
  // only show routes with meta.title
  let matched = [];
  const effectiveRoute = appStore.effectiveRoute;
  const routePath = effectiveRoute?.path || route.path;
  const routeMatched = effectiveRoute?.matched?.length ? effectiveRoute.matched : route.matched;
  const pathNum = findPathNum(routePath);
  // multi-level menu
  if (pathNum > 2) {
    const reg = /\/\w+/gi;
    const pathList = (routePath.match(reg) || []).map((item, index) => {
      if (index !== 0) item = item.slice(1);
      return item;
    });
    getMatched(pathList, permissionStore.defaultRoutes, matched);
  } else {
    matched = routeMatched.filter(item => item.meta && item.meta.title);
  }
  // 判断是否为首页
  if (!isDashboard(matched[0])) {
    matched = [{ path: '/index', meta: { title: 'home', i18nKey: 'app.route.home' } }].concat(matched);
  }
  levelList.value = matched.filter(item => item.meta && item.meta.title && item.meta.breadcrumb !== false);
};
const findPathNum = (str, char = '/') => {
  if (typeof str !== 'string' || str.length === 0) return 0;
  return str.split(char).length - 1;
};
const getMatched = (pathList, routeList, matched) => {
  const data = routeList.find(item => item.path == pathList[0] || (item.name += '').toLowerCase() == pathList[0]);
  if (data) {
    matched.push(data);
    if (data.children && pathList.length) {
      pathList.shift();
      getMatched(pathList, data.children, matched);
    }
  }
};
const isDashboard = (route: RouteLocationMatched) => {
  const name = route && (route.name as string);
  if (!name) {
    return false;
  }
  return name.trim() === 'Index';
};
const handleLink = item => {
  const { redirect, path } = item;
  const target = redirect || path;
  markNavigationIntent(target);
  router.push(target);
};

watchEffect(() => {
  // if you go to the redirect page, do not update the breadcrumbs
  if (route.path.startsWith('/redirect/')) return;
  getBreadcrumb();
});
onMounted(() => {
  getBreadcrumb();
});
</script>

<style lang="scss" scoped>
.app-breadcrumb.el-breadcrumb {
  display: inline-block;
  font-size: 13px;
  line-height: 1.2;
  margin-left: 4px;
  color: var(--app-text-muted);

  :deep(.el-breadcrumb__inner) {
    color: inherit;
    font-weight: 500;
  }

  .no-redirect {
    color: var(--app-text-title);
    cursor: text;
  }
}
</style>
