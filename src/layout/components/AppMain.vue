<template>
  <section class="app-main">
    <div class="app-main-route-shell">
      <router-view v-slot="{ Component, route }">
        <div class="app-main-route-content">
          <keep-alive :include="tagsViewStore.cachedViews">
            <component
              :is="Component"
              v-if="!route.meta.link"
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
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  height: calc(100vh - var(--app-header-height) - var(--app-tags-height));
  min-height: calc(100vh - var(--app-header-height) - var(--app-tags-height));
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
  height: 100vh;
  min-height: 100vh;
  padding-top: calc(var(--app-header-height) + 16px);
}

.app-main.with-fixed-header.with-tags-view {
  height: 100vh;
  min-height: 100vh;
  padding-top: calc(var(--app-header-height) + var(--app-tags-height) + 16px);
}

.app-main-route-shell {
  position: relative;
  display: flex;
  flex: 1 1 auto;
  min-height: 0;
  min-width: 0;
  width: 100%;
}

.app-main-route-content {
  display: flex;
  flex: 1 1 auto;
  height: 100%;
  min-height: 0;
  min-width: 0;
  width: 100%;
  overflow-x: hidden;
  overflow-y: auto;
  scrollbar-gutter: stable;
  scrollbar-width: thin;
  scrollbar-color: transparent transparent;
}

.app-main-route-content:hover,
.app-main-route-content:focus-within {
  scrollbar-color: var(--el-text-color-placeholder) transparent;
}

.app-main-route-content::-webkit-scrollbar-track {
  background-color: transparent;
}

.app-main-route-content::-webkit-scrollbar-thumb {
  background-color: transparent;
}

.app-main-route-content:hover::-webkit-scrollbar-thumb,
.app-main-route-content:focus-within::-webkit-scrollbar-thumb {
  background-color: var(--el-text-color-placeholder);
}
</style>
<style lang="scss">
// 修复打开 el-dialog 时固定头部的滚动条补偿样式。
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
