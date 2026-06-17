<template>
  <section class="app-main">
    <div class="app-main-route-shell">
      <router-view v-slot="{ Component, route }">
        <div v-show="shouldShowRouteContent()" class="app-main-route-content">
          <keep-alive :include="tagsViewStore.cachedViews">
            <component
              :is="Component"
              v-if="shouldMountRouteContent(route.fullPath, route.meta.link)"
              :key="route.path"
              @vue:mounted="finishRouteLoading(route.fullPath)"
              @vue:activated="finishRouteLoading(route.fullPath)"
            />
          </keep-alive>
        </div>
        <route-loading-fallback v-if="shouldRenderRouteFallback(route.meta.link)" />
      </router-view>
    </div>
    <iframe-toggle />
  </section>
</template>

<script setup name="AppMain" lang="ts">
import { useAppStore } from '@/store/modules/app';
import { useTagsViewStore } from '@/store/modules/tagsView';
import IframeToggle from './IframeToggle/index.vue';
import RouteLoadingFallback from './RouteLoadingFallback.vue';

const route = useRoute();
const appStore = useAppStore();
const tagsViewStore = useTagsViewStore();

watchEffect(() => {
  addIframe();
});

function addIframe() {
  if (route.meta.link) {
    useTagsViewStore().addIframeView(route);
    appStore.clearNavigationIntent('iframe-route');
    appStore.finishRouteLoading();
  }
}

function shouldMountRouteContent(fullPath: string, link: unknown): boolean {
  if (link) {
    return false;
  }
  if (!appStore.routeLoading.visible) {
    return true;
  }
  return appStore.routeLoading.targetFullPath === fullPath;
}

function shouldShowRouteContent(): boolean {
  return !appStore.routeLoading.visible;
}

function shouldRenderRouteFallback(link: unknown): boolean {
  return Boolean(appStore.routeLoading.visible && !link);
}

function finishRouteLoading(fullPath: string) {
  if (appStore.routeLoading.targetFullPath && appStore.routeLoading.targetFullPath !== fullPath) {
    return;
  }
  appStore.clearNavigationIntent('route-ready');
  appStore.finishRouteLoading();
}
</script>

<style lang="scss" scoped>
.app-main {
  min-height: 100vh;
  width: 100%;
  position: relative;
  overflow: hidden;
  padding: 16px;

  &:fullscreen,
  &:-webkit-full-screen,
  &:-moz-full-screen,
  &:-ms-fullscreen {
    background: var(--el-bg-color);
    overflow-y: auto;
  }
}

.app-main.with-fixed-header {
  padding-top: calc(var(--app-header-height) + 16px);
  min-height: calc(100vh - var(--app-header-height));
}

.app-main.with-fixed-header.with-tags-view {
  min-height: calc(100vh - var(--app-header-height) - var(--app-tags-height));
  padding-top: calc(var(--app-header-height) + var(--app-tags-height) + 16px);
}

.app-main-route-shell {
  position: relative;
  min-height: inherit;
}

.app-main-route-content {
  min-height: inherit;
}
</style>
<style lang="scss">
// fix css style bug in open el-dialog
.el-popup-parent--hidden {
  .fixed-header {
    padding-right: 6px;
  }
}

::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

::-webkit-scrollbar-track {
  background-color: var(--el-fill-color-lighter);
}

::-webkit-scrollbar-thumb {
  background-color: var(--el-text-color-placeholder);
  border-radius: 999px;
}
</style>
