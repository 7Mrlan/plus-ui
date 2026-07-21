<template>
  <main
    class="relative min-h-screen overflow-x-hidden bg-white px-5 py-7 text-slate-950 sm:px-8"
    :aria-label="t('app.applicationSwitch.aria')"
  >
    <div class="mx-auto flex w-[min(1268px,100%)] flex-col">
      <header class="grid items-center gap-4 lg:grid-cols-[1fr_minmax(360px,640px)_1fr]">
        <div class="hidden lg:block" aria-hidden="true"></div>

        <form
          class="relative flex h-12 w-full items-center rounded-[18px] border border-slate-100 bg-white px-4 shadow-[0_10px_28px_rgba(15,23,42,0.045)] ring-1 ring-slate-950/[0.03] transition-[box-shadow,border-color,background-color] duration-150 focus-within:border-blue-300 focus-within:shadow-[0_0_0_3px_rgba(37,99,235,0.10),0_12px_30px_rgba(15,23,42,0.06)]"
          role="search"
          @submit.prevent
        >
          <Search class="mr-3 h-[18px] w-[18px] shrink-0 text-slate-400" aria-hidden="true" />
          <input
            ref="searchInputRef"
            v-model.trim="rawSearchKeyword"
            class="h-full min-w-0 flex-1 appearance-none border-0 bg-transparent p-0 text-[14px] text-slate-900 shadow-none outline-none ring-0 placeholder:text-slate-400 focus:border-0 focus:outline-none focus:ring-0 focus-visible:outline-none"
            type="text"
            autocomplete="off"
            spellcheck="false"
            :placeholder="t('app.applicationSwitch.searchPlaceholder')"
            :aria-label="t('app.applicationSwitch.searchAria')"
            @keydown.esc.stop.prevent="clearSearch"
          />
          <button
            v-if="rawSearchKeyword"
            type="button"
            class="mr-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-200"
            :aria-label="t('app.applicationSwitch.clearSearch')"
            @click="clearSearch"
          >
            <X class="h-4 w-4" aria-hidden="true" />
          </button>
          <kbd
            class="hidden h-7 shrink-0 items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 text-[11px] font-medium leading-none text-slate-400 sm:flex"
          >
            {{ t('app.search.shortcutOpen') }}
          </kbd>
        </form>

        <div class="flex justify-start lg:justify-end">
          <DropdownMenuRoot v-model:open="userMenuOpen">
            <DropdownMenuTrigger as-child :disabled="isNavigationBusy">
              <button
                type="button"
                class="group flex h-11 items-center gap-2.5 rounded-full border border-slate-100 bg-white py-1 pl-1 pr-3 text-sm font-medium text-slate-700 shadow-[0_8px_22px_rgba(15,23,42,0.045)] ring-1 ring-slate-950/[0.03] transition hover:border-blue-200 hover:bg-blue-50/75 hover:text-blue-700 hover:shadow-[0_0_0_1px_rgba(37,99,235,0.10),0_10px_24px_rgba(37,99,235,0.09)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-200 disabled:pointer-events-none disabled:opacity-70"
                :aria-label="t('app.applicationSwitch.openUserMenu')"
              >
                <span
                  class="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-600 text-[13px] font-semibold text-white shadow-[0_8px_18px_rgba(37,99,235,0.20)]"
                  aria-hidden="true"
                >
                  <img class="h-full w-full object-cover" :src="userAvatar" alt="" @error="handleAvatarLoadError" />
                </span>
                <span class="max-w-[130px] truncate">{{ displayName }}</span>
                <ChevronDown class="h-4 w-4 text-slate-400 transition group-data-[state=open]:rotate-180" aria-hidden="true" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuPortal>
              <DropdownMenuContent
                align="end"
                side="bottom"
                :side-offset="10"
                class="z-[10010] w-max min-w-[150px] rounded-2xl border border-slate-200 bg-white p-1.5 text-sm text-slate-700 shadow-[0_12px_30px_rgba(15,23,42,0.10)] outline-none"
              >
                <DropdownMenuItem
                  class="flex h-10 cursor-pointer select-none items-center gap-2.5 rounded-xl px-2.5 outline-none transition data-[disabled]:pointer-events-none data-[highlighted]:bg-blue-50 data-[highlighted]:text-blue-700 data-[disabled]:opacity-50"
                  :disabled="isNavigationBusy"
                  @select="requestLogout"
                >
                  <LogOut class="h-4 w-4 text-slate-400" aria-hidden="true" />
                  <span>{{ t('navbar.logout') }}</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator class="my-1 h-px bg-slate-100" />
                <DropdownMenuItem
                  class="flex h-10 cursor-pointer select-none items-center gap-2.5 rounded-xl px-2.5 outline-none transition data-[disabled]:pointer-events-none data-[highlighted]:bg-blue-50 data-[highlighted]:text-blue-700 data-[disabled]:opacity-50"
                  :disabled="isNavigationBusy"
                  @select="handleBackHome"
                >
                  <Home class="h-4 w-4 text-slate-400" aria-hidden="true" />
                  <span>{{ t('app.applicationSwitch.backHome') }}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenuPortal>
          </DropdownMenuRoot>
        </div>
      </header>

      <nav
        class="mt-6 flex flex-wrap items-center gap-2"
        :aria-label="t('app.applicationCenter.categoryFilterAria')"
      >
        <button
          v-for="category in primaryCategories"
          :key="category.value"
          type="button"
          class="group flex h-9 items-center gap-2 rounded-full border px-3 text-[13px] font-medium transition-[background-color,border-color,color,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-200"
          :class="getCategoryButtonClass(category.value)"
          @click="selectCategoryOption(category.value)"
        >
          <component :is="categoryIconMap[category.icon]" class="h-3.5 w-3.5" aria-hidden="true" />
          <span>{{ category.label }}</span>
          <span class="rounded-full px-1.5 py-0.5 text-[11px] leading-none" :class="getCategoryCountClass(category.value)">
            {{ category.count }}
          </span>
        </button>

        <DropdownMenuRoot v-if="overflowCategories.length > 0" v-model:open="categoryMenuOpen">
          <DropdownMenuTrigger as-child>
            <button
              type="button"
              class="group flex h-9 items-center gap-2 rounded-full border px-3 text-[13px] font-medium transition-[background-color,border-color,color,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-200"
              :class="activeOverflowCategory ? activeCategoryButtonClass : inactiveCategoryButtonClass"
              :aria-label="t('app.applicationSwitch.categoryMoreAria')"
            >
              <Boxes class="h-3.5 w-3.5" aria-hidden="true" />
              <span>{{ activeOverflowCategory?.label || t('app.applicationSwitch.more') }}</span>
              <ChevronDown class="h-3.5 w-3.5 transition group-data-[state=open]:rotate-180" aria-hidden="true" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuPortal>
            <DropdownMenuContent
              align="start"
              side="bottom"
              :side-offset="8"
              class="z-[10010] min-w-48 rounded-2xl border border-slate-200 bg-white p-1.5 text-sm text-slate-700 shadow-[0_12px_30px_rgba(15,23,42,0.10)] outline-none"
            >
              <DropdownMenuItem
                v-for="category in overflowCategories"
                :key="category.value"
                class="flex h-10 cursor-pointer select-none items-center justify-between gap-4 rounded-xl px-3 outline-none transition data-[highlighted]:bg-blue-50 data-[highlighted]:text-blue-700"
                :class="{ 'bg-blue-50 text-blue-700': activeCategory === category.value }"
                @select="selectOverflowCategory(category.value)"
              >
                <span>{{ category.label }}</span>
                <span class="rounded-full bg-slate-100 px-1.5 py-0.5 text-[11px] leading-none text-slate-500">{{ category.count }}</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenuPortal>
        </DropdownMenuRoot>
      </nav>

      <div
        v-if="errorMessage"
        class="mt-5 flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 shadow-[0_12px_28px_rgba(220,38,38,0.08)]"
        role="alert"
      >
        <CircleAlert class="h-4 w-4 shrink-0" aria-hidden="true" />
        <span class="min-w-0 flex-1">{{ errorMessage }}</span>
        <button
          type="button"
          class="rounded-full bg-white px-3 py-1.5 text-xs font-medium text-red-700 shadow-sm transition hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-200"
          @click="loadApplications"
        >
          {{ t('app.applicationSwitch.errorRetry') }}
        </button>
      </div>

      <section class="mt-7 min-h-0 [content-visibility:auto] [contain-intrinsic-size:520px]" :aria-label="t('app.applicationSwitch.allRegion')">
        <div class="mb-3 flex items-center justify-between gap-4">
          <h2 class="flex items-center gap-2 text-lg font-semibold tracking-normal text-slate-950">
            <Grid3X3 class="h-[18px] w-[18px] text-blue-500" aria-hidden="true" />
            <span>{{ t('app.workspace.allApps') }}</span>
          </h2>
          <span class="rounded-full bg-white/80 px-3 py-1 text-xs font-medium text-slate-500 shadow-sm ring-1 ring-slate-950/[0.04]">
            {{ t('app.applicationSwitch.resultCount', { count: filteredApplications.length }) }}
          </span>
        </div>

        <div
          ref="gridViewportRef"
          class="-m-4 overflow-auto p-4 [scrollbar-gutter:stable]"
          :style="gridViewportStyle"
        >
          <div v-if="loading" class="grid grid-cols-1 gap-4 sm:grid-cols-[repeat(auto-fill,198px)]">
            <span
              v-for="item in 18"
              :key="item"
              class="h-[88px] w-full animate-pulse rounded-2xl border border-slate-100 bg-slate-50 sm:w-[198px]"
            />
          </div>
          <div
            v-else-if="filteredApplications.length === 0"
            class="flex min-h-[260px] items-center justify-center rounded-[28px] border border-dashed border-slate-200 bg-white/50 px-6 text-center"
          >
            <div>
              <Search class="mx-auto h-7 w-7 text-blue-400" aria-hidden="true" />
              <strong class="mt-3 block text-sm font-semibold text-slate-700">{{ t('app.workspace.emptySearchTitle') }}</strong>
              <p class="mt-1 text-xs text-slate-500">{{ t('app.workspace.emptySearchDescription') }}</p>
            </div>
          </div>
          <div v-else class="relative" :style="virtualCanvasStyle">
            <div
              v-for="virtualItem in virtualItems"
              :key="String(virtualItem.key)"
              class="absolute left-0 top-0 will-change-transform"
              :style="getVirtualItemStyle(virtualItem)"
            >
              <ApplicationCard
                v-if="filteredApplications[virtualItem.index]"
                v-memo="[
                  filteredApplications[virtualItem.index].key,
                  filteredApplications[virtualItem.index].name,
                  filteredApplications[virtualItem.index].description,
                  launchingKey,
                  isNavigationBusy
                ]"
                :card="filteredApplications[virtualItem.index]"
                :subtitle="filteredApplications[virtualItem.index].description"
                :launching="launchingKey === filteredApplications[virtualItem.index].key"
                :disabled="isNavigationBusy"
                @launch="launchApplication"
              />
            </div>
          </div>
        </div>
      </section>

      <section class="mt-8 [content-visibility:auto] [contain-intrinsic-size:132px]" :aria-label="t('app.applicationSwitch.recentRegion')">
        <div class="mb-3 flex items-center justify-between gap-4">
          <h2 class="flex items-center gap-2 text-lg font-semibold tracking-normal text-slate-950">
            <Clock3 class="h-[18px] w-[18px] text-blue-500" aria-hidden="true" />
            <span>{{ t('app.workspace.recent') }}</span>
          </h2>
          <span v-if="loading" class="flex items-center gap-2 text-xs font-medium text-slate-400">
            <LoaderCircle class="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            {{ t('app.applicationSwitch.loadingStatus') }}
          </span>
        </div>

        <div class="-m-4 grid grid-cols-1 gap-4 p-4 sm:grid-cols-[repeat(auto-fill,198px)]">
          <template v-if="loading">
            <span v-for="item in 6" :key="item" class="h-[88px] w-full animate-pulse rounded-2xl border border-slate-100 bg-slate-50 sm:w-[198px]" />
          </template>
          <ApplicationCard
            v-for="card in visibleRecentApplications"
            v-else
            :key="card.key"
            v-memo="[card.key, card.name, card.recentCaption, launchingKey, isNavigationBusy]"
            :card="card"
            :subtitle="card.recentCaption"
            :launching="launchingKey === card.key"
            :disabled="isNavigationBusy"
            @launch="launchApplication"
          />
          <div
            v-if="!loading && visibleRecentApplications.length === 0"
            class="col-span-full flex min-h-[88px] items-center gap-3 rounded-2xl border border-dashed border-slate-200 bg-white/55 px-4 py-3 text-sm text-slate-500"
          >
            <Sparkles class="h-5 w-5 text-blue-400" aria-hidden="true" />
            <div>
              <strong class="block text-[13.5px] font-semibold text-slate-700">{{ t('app.workspace.emptyRecentTitle') }}</strong>
              <p class="mt-0.5 text-xs text-slate-500">{{ t('app.applicationSwitch.emptyRecentDescription') }}</p>
            </div>
          </div>
        </div>
      </section>
    </div>

    <DialogRoot v-model:open="logoutConfirmOpen">
      <DialogPortal>
        <DialogOverlay class="fixed inset-0 z-[10020] bg-slate-950/[0.18] backdrop-blur-sm" />
        <DialogContent
          class="fixed left-1/2 top-1/2 z-[10021] w-[min(420px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 rounded-[26px] border border-white/80 bg-white/[0.96] p-6 text-slate-900 shadow-[0_28px_90px_rgba(15,23,42,0.24)] outline-none backdrop-blur-xl"
        >
          <DialogTitle class="text-base font-semibold text-slate-950">{{ t('navbar.systemTip') }}</DialogTitle>
          <DialogDescription class="mt-2 text-sm leading-6 text-slate-500">{{ t('navbar.logoutConfirm') }}</DialogDescription>
          <div class="mt-6 flex justify-end gap-2">
            <DialogClose as-child>
              <button
                type="button"
                class="h-9 rounded-full border border-slate-200 bg-white px-4 text-sm font-medium text-slate-600 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-200"
              >
                {{ t('common.cancel') }}
              </button>
            </DialogClose>
            <button
              type="button"
              class="h-9 rounded-full bg-red-600 px-4 text-sm font-medium text-white shadow-[0_12px_26px_rgba(220,38,38,0.24)] transition hover:bg-red-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-200"
              @click="confirmLogout"
            >
              {{ t('common.confirm') }}
            </button>
          </div>
        </DialogContent>
      </DialogPortal>
    </DialogRoot>

    <Teleport to="body">
      <TransitionGroup
        tag="div"
        class="fixed right-5 top-5 z-[10030] flex w-[min(360px,calc(100vw-40px))] flex-col gap-2"
        enter-active-class="transition duration-150 ease-out"
        enter-from-class="translate-y-2 opacity-0"
        enter-to-class="translate-y-0 opacity-100"
        leave-active-class="transition duration-150 ease-in"
        leave-from-class="translate-y-0 opacity-100"
        leave-to-class="translate-y-2 opacity-0"
      >
        <div
          v-for="toast in toastItems"
          :key="toast.id"
          class="rounded-2xl border px-4 py-3 text-sm font-medium shadow-[0_18px_50px_rgba(15,23,42,0.16)] backdrop-blur-xl"
          :class="toastToneClasses[toast.tone]"
        >
          {{ toast.message }}
        </div>
      </TransitionGroup>
    </Teleport>

    <Teleport to="body">
      <Transition
        enter-active-class="transition duration-150 ease-out"
        enter-from-class="opacity-0"
        enter-to-class="opacity-100"
        leave-active-class="transition duration-150 ease-in"
        leave-from-class="opacity-100"
        leave-to-class="opacity-0"
      >
        <div v-if="launchOverlayVisible" class="fixed inset-0 z-[10025] grid place-items-center bg-white/70 backdrop-blur-md">
          <div class="mx-5 w-[min(360px,calc(100vw-40px))] rounded-[30px] border border-white/90 bg-white/[0.94] p-7 text-center shadow-[0_30px_100px_rgba(37,99,235,0.18)]">
            <span class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-[0_18px_36px_rgba(37,99,235,0.28)]">
              <LoaderCircle class="h-6 w-6 animate-spin" aria-hidden="true" />
            </span>
            <strong class="mt-5 block text-base font-semibold text-slate-950">{{ launchOverlayTitle }}</strong>
            <p class="mt-1.5 text-sm leading-6 text-slate-500">{{ launchOverlayDescription }}</p>
          </div>
        </div>
      </Transition>
    </Teleport>
  </main>
</template>

<script setup name="SsoApplicationSwitch" lang="ts">
import type { CSSProperties, Component, Ref } from 'vue';
import { computed, nextTick, onMounted, ref, toRefs, watch } from 'vue';
import { useElementSize, useEventListener } from '@vueuse/core';
import { useVirtualizer, type VirtualItem } from '@tanstack/vue-virtual';
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuRoot,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from 'reka-ui';
import {
  Boxes,
  BriefcaseBusiness,
  ChevronDown,
  CircleAlert,
  Clock3,
  Code2,
  Folder,
  Grid3X3,
  Home,
  LoaderCircle,
  LogOut,
  Search,
  Sparkles,
  X
} from '@lucide/vue';
import tab from '@/plugins/tab';
import router from '@/router';
import defaultProfileAvatar from '@/assets/login/defaultProfile.svg';
import { useUserStore } from '@/store/modules/user';
import { useDict } from '@/utils/dict';
import { useAppI18n } from '@/utils/i18n';
import { finishInitialLoaderAfterPaint } from '@/utils/initialLoader';
import ApplicationCard from './components/ApplicationCard.vue';
import {
  applicationSwitchAllCategoryValue,
  useApplicationSwitch
} from './useApplicationSwitch';
import type { ApplicationSwitchCategoryIcon, ApplicationSwitchToastTone } from './types';

/** `useDict` 返回的 OAuth 应用分类字典引用。 */
interface DictRefs {
  oauth_app_category: Ref<DictDataOption[]>;
}

const { oauth_app_category: oauthAppCategory } = toRefs(useDict('oauth_app_category')) as unknown as DictRefs;
const { t } = useAppI18n();
const userStore = useUserStore();
const searchInputRef = ref<HTMLInputElement>();
const gridViewportRef = ref<HTMLElement>();
const userMenuOpen = ref(false);
const categoryMenuOpen = ref(false);
const logoutConfirmOpen = ref(false);
const navigationState = ref<'home' | 'logout'>();
const failedAvatarUrl = ref<string>();
const displayName = computed(() => userStore.nickname || userStore.currentUser?.userName || t('app.navbar.admin'));
const userAvatar = computed(() => {
  const avatar = userStore.avatar;
  return avatar && avatar !== failedAvatarUrl.value ? avatar : defaultProfileAvatar;
});

/** 远程头像资源加载失败时，改为显示随前端构建发布的默认头像。 */
function handleAvatarLoadError(): void {
  failedAvatarUrl.value = userStore.avatar;
}
const {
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
  metrics,
  clearSearch,
  selectCategory,
  loadApplications,
  launchApplication,
  backHome,
  resetLaunchState,
  pushToast
} = useApplicationSwitch(
  {
    allCategory: t('app.workspace.allCategory'),
    uncategorized: t('app.workspace.uncategorized'),
    unnamedApp: t('app.workspace.unnamedApp'),
    noVisitRecord: t('app.workspace.noVisitRecord'),
    authorizeUrlMissing: name => t('app.workspace.authorizeUrlMissing', { name }),
    loadFailed: message => t('app.applicationSwitch.loadFailed', { message }),
    launchFailed: message => t('app.applicationSwitch.launchFailed', { message })
  },
  oauthAppCategory
);
const { width: viewportWidth } = useElementSize(gridViewportRef);
const columnCount = computed(() => {
  const width = viewportWidth.value;
  if (width <= 0) {
    return 1;
  }
  return Math.max(1, Math.floor((width + metrics.gap) / (metrics.cardWidth + metrics.gap)));
});
const effectiveCardWidth = computed(() => {
  if (viewportWidth.value <= 0) {
    return metrics.cardWidth;
  }
  return columnCount.value === 1 ? viewportWidth.value : metrics.cardWidth;
});
const virtualizer = useVirtualizer(
  computed(() => ({
    count: filteredApplications.value.length,
    getScrollElement: () => gridViewportRef.value,
    estimateSize: () => metrics.cardHeight,
    lanes: columnCount.value,
    gap: metrics.gap,
    overscan: metrics.overscan,
    getItemKey: (index: number) => filteredApplications.value[index]?.key ?? index
  }))
);
const virtualItems = computed(() => virtualizer.value.getVirtualItems());
const gridViewportStyle = computed<CSSProperties>(() => {
  if (loading.value || filteredApplications.value.length === 0) {
    return {};
  }
  const rowCount = Math.max(1, Math.ceil(filteredApplications.value.length / columnCount.value));
  const contentHeight = rowCount * metrics.cardHeight + Math.max(0, rowCount - 1) * metrics.gap + 32;
  return {
    height: `min(${contentHeight}px, 520px, max(128px, calc(100vh - 360px)))`
  };
});
const virtualCanvasStyle = computed<CSSProperties>(() => ({
  height: `${virtualizer.value.getTotalSize()}px`,
  width: `${columnCount.value * effectiveCardWidth.value + (columnCount.value - 1) * metrics.gap}px`
}));
const isNavigationBusy = computed(() => Boolean(launchingKey.value || navigationState.value));
const launchOverlayVisible = computed(() => Boolean(launchingKey.value || navigationState.value));
const launchOverlayTitle = computed(() => {
  if (navigationState.value === 'home') {
    return t('app.applicationSwitch.navigatingHome');
  }
  if (navigationState.value === 'logout') {
    return t('app.applicationSwitch.loggingOut');
  }
  return t('app.applicationSwitch.launchingApp', { name: launchingCard.value?.name || t('app.applicationSwitch.launchingGeneric') });
});
const launchOverlayDescription = computed(() => {
  if (navigationState.value === 'home') {
    return t('app.applicationSwitch.navigatingHomeDescription');
  }
  if (navigationState.value === 'logout') {
    return t('app.applicationSwitch.loggingOutDescription');
  }
  return t('app.applicationSwitch.launchingDescription');
});
const activeCategoryButtonClass =
  'border-blue-600 bg-blue-600 text-white shadow-[0_10px_24px_rgba(37,99,235,0.20)]';
const inactiveCategoryButtonClass =
  'border-slate-100 bg-white text-slate-600 shadow-[0_6px_18px_rgba(15,23,42,0.035)] hover:border-blue-200 hover:bg-blue-50/75 hover:text-blue-700 hover:shadow-[0_0_0_1px_rgba(37,99,235,0.10),0_10px_24px_rgba(37,99,235,0.09)]';
const activeCategoryCountClass = 'bg-white/20 text-white';
const inactiveCategoryCountClass = 'bg-slate-100 text-slate-500 group-hover:bg-blue-100 group-hover:text-blue-700';
const toastToneClasses: Record<ApplicationSwitchToastTone, string> = {
  success: 'border-emerald-200/80 bg-emerald-50/95 text-emerald-700',
  error: 'border-red-200/80 bg-red-50/95 text-red-700',
  info: 'border-blue-200/80 bg-blue-50/95 text-blue-700'
};
const categoryIconMap: Record<ApplicationSwitchCategoryIcon, Component> = {
  all: Grid3X3,
  office: BriefcaseBusiness,
  dev: Code2,
  default: Folder
};

watch([activeCategory, searchKeyword], () => {
  gridViewportRef.value?.scrollTo({ top: 0, left: 0 });
  virtualizer.value.scrollToOffset(0);
});

watch(columnCount, () => {
  virtualizer.value.measure();
});

useEventListener(window, 'keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    searchInputRef.value?.focus();
  }
  if (event.key === 'Escape' && document.activeElement === searchInputRef.value) {
    clearSearch();
  }
});

useEventListener(window, 'resize', () => {
  closeFloatingUi();
});

useEventListener(window, 'pageshow', () => {
  resetTransientUiState();
});

useEventListener(window, 'pagehide', () => {
  resetTransientUiState();
});

useEventListener(document, 'visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    resetTransientUiState();
  }
});

/** 生成分类按钮的 Tailwind 状态类，保证主分类和更多分类的选中状态完全一致。 */
function getCategoryButtonClass(category: string): string {
  return activeCategory.value === category ? activeCategoryButtonClass : inactiveCategoryButtonClass;
}

/** 生成分类数量胶囊的 Tailwind 状态类。 */
function getCategoryCountClass(category: string): string {
  return activeCategory.value === category ? activeCategoryCountClass : inactiveCategoryCountClass;
}

/** 切换主分类后收起可能仍打开的更多分类菜单。 */
function selectCategoryOption(category: string): void {
  selectCategory(category);
  categoryMenuOpen.value = false;
}

/** 切换更多分类后关闭 Reka 菜单，避免键盘焦点停留在已隐藏项上。 */
function selectOverflowCategory(category: string): void {
  selectCategory(category);
  categoryMenuOpen.value = false;
}

/** 生成虚拟卡片单元格样式，DOM 数量仅跟随可视区和 overscan。 */
function getVirtualItemStyle(item: VirtualItem): CSSProperties {
  return {
    width: `${effectiveCardWidth.value}px`,
    height: `${metrics.cardHeight}px`,
    transform: `translate3d(${item.lane * (effectiveCardWidth.value + metrics.gap)}px, ${item.start}px, 0)`
  };
}

/** 关闭所有由 Reka 管理的轻浮层。 */
function closeFloatingUi(): void {
  userMenuOpen.value = false;
  categoryMenuOpen.value = false;
}

/** 打开退出确认弹窗。 */
function requestLogout(): void {
  if (isNavigationBusy.value) {
    return;
  }
  closeFloatingUi();
  logoutConfirmOpen.value = true;
}

/** 进入项目首页前给出一帧明确反馈，并保留独立页历史以支持浏览器后退返回。 */
async function handleBackHome(): Promise<void> {
  if (isNavigationBusy.value) {
    return;
  }
  closeFloatingUi();
  navigationState.value = 'home';
  await nextTick();
  window.setTimeout(() => {
    // 离开前清理遮罩状态，浏览器后退或 BFCache 恢复时不保留“回到主页”loading。
    navigationState.value = undefined;
    backHome();
  }, 120);
}

/** 关闭退出确认弹窗并同步本地状态。 */
function closeLogoutDialog(): void {
  logoutConfirmOpen.value = false;
}

/** 确认退出当前 SSO 会话，并在成功后替换到登录页。 */
async function confirmLogout(): Promise<void> {
  closeLogoutDialog();
  navigationState.value = 'logout';
  try {
    await userStore.logout();
    // 登出成功后关闭本地页签缓存，再替换到登录页，避免已失效会话留在历史栈。
    tab.closeAllPage();
    window.location.replace(router.resolve('/login').href);
  } catch (error: unknown) {
    navigationState.value = undefined;
    pushToast('error', error instanceof Error ? error.message : String(error));
  }
}

/** 清理只属于跳转过程的临时 UI 状态，避免浏览器后退或 BFCache 恢复出卡死 loading。 */
function resetTransientUiState(): void {
  navigationState.value = undefined;
  resetLaunchState();
  closeFloatingUi();
  closeLogoutDialog();
}

onMounted(() => {
  finishInitialLoaderAfterPaint();
  if (activeCategory.value !== applicationSwitchAllCategoryValue) {
    selectCategory(applicationSwitchAllCategoryValue);
  }
  void loadApplications();
});
</script>
