<template>
  <main class="home-workspace" :aria-label="$t('app.aria.workspace')">
    <div class="workspace-canvas">
      <section class="workspace-metric-grid" :aria-label="$t('app.aria.workspaceMetrics')">
        <workspace-metric-card
          v-for="metric in metrics"
          :key="metric.key"
          :metric="metric"
          :value="animatedMetricValues[metric.key]"
        />
      </section>

      <el-alert
        v-if="errorMessage"
        class="workspace-alert"
        :closable="false"
        type="error"
        show-icon
        :title="errorMessage"
      />

      <workspace-section title-id="allAppsTitle" :title="$t('app.workspace.allApps')">
        <workspace-category-tabs
          :categories="categories"
          :active-category="activeCategory"
          @select="selectCategory"
        />

        <div v-loading="loading" class="workspace-card-grid workspace-card-grid--catalog">
          <workspace-app-card
            v-for="(app, index) in filteredApplications"
            :key="`catalog-${app.appId}`"
            :app="app"
            variant="catalog"
            :index="index"
            :icon-base-url="applicationIconBaseUrl"
            :dict-options="oauthAppCategory"
            :favorite="isFavoriteApp(app)"
            :favorite-changing="isFavoriteChanging(app)"
            :show-favorite-action="false"
            @launch="launchApplication"
            @toggle-favorite="toggleFavorite"
          />
          <workspace-empty-state
            v-if="!loading && filteredApplications.length === 0"
            :title="$t('app.workspace.emptySearchTitle')"
            :description="$t('app.workspace.emptySearchDescription')"
          />
        </div>
      </workspace-section>

      <workspace-section title-id="favoriteTitle" :title="$t('app.workspace.favorite')">
        <template #action>
          <button
            type="button"
            class="workspace-section-action"
            :class="{ 'is-active': favoriteEditMode }"
            @click="toggleFavoriteEditMode"
          >
            {{ favoriteEditMode ? $t('app.workspace.done') : $t('app.workspace.edit') }}
            <el-icon><ArrowRight /></el-icon>
          </button>
        </template>
        <div v-loading="loading" class="workspace-card-grid workspace-card-grid--favorite">
          <workspace-app-card
            v-for="(app, index) in favoriteApps"
            :key="`favorite-${app.appId}`"
            :app="app"
            variant="favorite"
            :index="index"
            :icon-base-url="applicationIconBaseUrl"
            :dict-options="oauthAppCategory"
            :favorite="isFavoriteApp(app)"
            :favorite-changing="isFavoriteChanging(app)"
            :show-favorite-action="favoriteEditMode"
            @launch="launchApplication"
            @toggle-favorite="toggleFavorite"
          />
          <workspace-empty-state
            v-if="!loading && favoriteApps.length === 0"
            :title="$t('app.workspace.emptyFavoriteTitle')"
            :description="$t('app.workspace.emptyFavoriteDescription')"
          />
        </div>
      </workspace-section>

      <workspace-section title-id="recentTitle" :title="$t('app.workspace.recent')">
        <template #action>
          <button
            type="button"
            class="workspace-section-action"
            :disabled="recentApps.length <= 5"
            @click="toggleRecentExpanded"
          >
            {{ recentExpanded ? $t('app.workspace.collapse') : $t('app.common.more') }}
            <el-icon><ArrowRight /></el-icon>
          </button>
        </template>
        <div v-loading="loading" class="workspace-card-grid workspace-card-grid--recent">
          <workspace-app-card
            v-for="(app, index) in visibleRecentApps"
            :key="`recent-${app.appId}`"
            :app="app"
            variant="recent"
            :index="index"
            :icon-base-url="applicationIconBaseUrl"
            :dict-options="oauthAppCategory"
            :favorite="isFavoriteApp(app)"
            :favorite-changing="isFavoriteChanging(app)"
            :show-favorite-action="false"
            @launch="launchApplication"
            @toggle-favorite="toggleFavorite"
          />
          <workspace-empty-state
            v-if="!loading && recentApps.length === 0"
            :title="$t('app.workspace.emptyRecentTitle')"
            :description="$t('app.workspace.emptyRecentDescription')"
          />
        </div>
      </workspace-section>
    </div>
  </main>
</template>

<script setup name="Index" lang="ts">
import { ArrowRight } from '@element-plus/icons-vue';
import WorkspaceAppCard from './workspace/components/WorkspaceAppCard.vue';
import WorkspaceCategoryTabs from './workspace/components/WorkspaceCategoryTabs.vue';
import WorkspaceEmptyState from './workspace/components/WorkspaceEmptyState.vue';
import WorkspaceMetricCard from './workspace/components/WorkspaceMetricCard.vue';
import WorkspaceSection from './workspace/components/WorkspaceSection.vue';
import { useWorkspaceDashboard } from './workspace/composables/useWorkspaceDashboard';
import { getUploadDisplayBaseUrl } from '@/utils/upload';

const applicationIconBaseUrl = getUploadDisplayBaseUrl();
const {
  loading,
  errorMessage,
  recentApps,
  visibleRecentApps,
  favoriteApps,
  activeCategory,
  recentExpanded,
  favoriteEditMode,
  animatedMetricValues,
  oauthAppCategory,
  metrics,
  categories,
  filteredApplications,
  loadDashboard,
  playMetricAnimation,
  stopMetricAnimation,
  selectCategory,
  toggleRecentExpanded,
  toggleFavoriteEditMode,
  isFavoriteApp,
  isFavoriteChanging,
  launchApplication,
  toggleFavorite
} = useWorkspaceDashboard();

onMounted(() => {
  void loadDashboard();
});

onActivated(() => {
  playMetricAnimation();
});

onDeactivated(() => {
  stopMetricAnimation();
});

onBeforeUnmount(() => {
  stopMetricAnimation();
});
</script>

<style scoped lang="scss">
.home-workspace {
  --workspace-page-bg: #f5f5f7;
  --workspace-ink: #111827;
  --workspace-muted: #6b7280;
  --workspace-line: rgb(17 24 39 / 8%);
  --workspace-glass: rgb(255 255 255 / 72%);
  --workspace-accent: #007aff;
  --workspace-ease: cubic-bezier(0.2, 0.8, 0.2, 1);

  position: relative;
  flex: 1 1 auto;
  width: 100%;
  height: 100%;
  min-width: 0;
  overflow: auto;
  border-radius: 20px;
  background:
    linear-gradient(180deg, rgb(255 255 255 / 96%) 0%, rgb(250 251 255 / 88%) 34%, var(--workspace-page-bg) 100%),
    linear-gradient(115deg, rgb(0 122 255 / 8%) 0%, transparent 42%);
  color: var(--workspace-ink);
  scrollbar-width: thin;

  &::before {
    position: absolute;
    inset: 0;
    content: '';
    pointer-events: none;
    background:
      linear-gradient(90deg, rgb(255 255 255 / 64%), transparent 28%, rgb(255 255 255 / 38%) 100%),
      repeating-linear-gradient(90deg, rgb(17 24 39 / 2%) 0 1px, transparent 1px 96px);
    mask-image: linear-gradient(180deg, #000 0%, transparent 62%);
  }
}

.workspace-canvas {
  position: relative;
  z-index: 1;
  display: grid;
  width: 100%;
  min-height: 100%;
  gap: 18px;
  margin: 0 auto;
  padding: 28px clamp(18px, 2vw, 32px) 32px;
}

.workspace-metric-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 14px;
}

.workspace-card-grid {
  display: grid;
  min-height: 86px;
  gap: 10px;
}

.workspace-card-grid--catalog {
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 12px;
}

.workspace-card-grid--recent {
  grid-template-columns: repeat(5, minmax(0, 1fr));
}

.workspace-card-grid--favorite {
  grid-template-columns: repeat(5, minmax(0, 1fr));
}

.workspace-alert {
  margin: -4px 0 0;
}

.workspace-section-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 54px;
  min-height: 28px;
  gap: 4px;
  padding: 0 10px;
  border: 1px solid rgb(17 24 39 / 7%);
  border-radius: 999px;
  background: rgb(255 255 255 / 76%);
  color: #667085;
  cursor: pointer;
  font-size: 12px;
  line-height: 1;
  backdrop-filter: blur(14px);
  transition:
    color 0.18s var(--workspace-ease),
    border-color 0.18s var(--workspace-ease),
    background 0.18s var(--workspace-ease),
    box-shadow 0.18s var(--workspace-ease),
    transform 0.18s var(--workspace-ease);

  .el-icon {
    font-size: 12px;
  }

  &:hover,
  &:focus-visible,
  &.is-active {
    border-color: rgb(0 122 255 / 20%);
    background: rgb(0 122 255 / 10%);
    color: var(--workspace-accent);
    box-shadow: 0 8px 18px rgb(0 122 255 / 10%);
    outline: none;
    transform: translateY(-1px);
  }

  &:disabled {
    cursor: default;
    opacity: 0.54;
    transform: none;
  }
}

@media (max-width: 1280px) {
  .workspace-metric-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .workspace-card-grid--recent,
  .workspace-card-grid--favorite,
  .workspace-card-grid--catalog {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 760px) {
  .home-workspace {
    border-radius: 12px;
  }

  .workspace-canvas {
    gap: 18px;
    padding: 16px;
  }

  .workspace-metric-grid,
  .workspace-card-grid--recent,
  .workspace-card-grid--favorite,
  .workspace-card-grid--catalog {
    grid-template-columns: 1fr;
  }
}

@media (prefers-reduced-motion: reduce) {
  .home-workspace *,
  .home-workspace *::before,
  .home-workspace *::after {
    animation-duration: 0.001ms !important;
    animation-iteration-count: 1 !important;
    scroll-behavior: auto !important;
    transition-duration: 0.001ms !important;
  }
}

:global(html.dark) .home-workspace {
  --workspace-page-bg: #0f172a;
  --workspace-ink: #f8fafc;
  --workspace-muted: #a6b1c2;
  --workspace-line: rgb(255 255 255 / 10%);
  --workspace-glass: rgb(15 23 42 / 64%);
  --workspace-accent: #0a84ff;

  background:
    linear-gradient(180deg, #111827 0%, var(--workspace-page-bg) 54%, #0b1220 100%),
    linear-gradient(115deg, rgb(10 132 255 / 14%) 0%, transparent 42%);
}
</style>
