<template>
  <div class="p-2 app-container hyn-doc-shell">
    <aside class="hyn-doc-sidebar" aria-label="HYN 组件文档导航">
      <router-link class="hyn-doc-brand" to="/component/hyn">
        <span class="hyn-doc-brand__mark">HYN</span>
        <span>
          <strong>组件文档</strong>
          <small>High-performance UI</small>
        </span>
      </router-link>

      <nav class="hyn-doc-nav">
        <router-link class="hyn-doc-nav__item" to="/component/hyn" :class="{ 'is-active': isHomeActive }">
          <span>文档首页</span>
          <small>Overview</small>
        </router-link>
        <router-link
          v-for="entry in docEntries"
          :key="entry.slug"
          class="hyn-doc-nav__item"
          :to="`/component/hyn/${entry.slug}`"
          :class="{ 'is-active': activeSlug === entry.slug }"
        >
          <span>{{ entry.title }}</span>
          <small>{{ entry.caption }}</small>
        </router-link>
      </nav>
    </aside>

    <main ref="contentRef" class="hyn-doc-content" tabindex="0">
      <router-view />
    </main>
  </div>
</template>

<script setup name="HynComponentDocsLayout" lang="ts">
import { getSortedHynComponentDocEntries } from './docs/catalog';

const route = useRoute();
const contentRef = ref<HTMLElement | null>(null);
const docEntries = getSortedHynComponentDocEntries();

const activeSlug = computed(() => {
  const path = route.path.replace(/\/+$/, '');
  return docEntries.find(entry => path.endsWith(`/${entry.slug}`))?.slug ?? '';
});

const isHomeActive = computed(() => {
  return route.path.replace(/\/+$/, '') === '/component/hyn';
});

/** 切换文档路由后只重置右侧文档滚动区，不影响系统主页面滚动。 */
const scrollContentToTop = (): void => {
  contentRef.value?.scrollTo({ top: 0, behavior: 'auto' });
};

watch(
  () => route.fullPath,
  async () => {
    await nextTick();
    scrollContentToTop();
  }
);
</script>

<style lang="scss">
.hyn-doc-shell {
  display: grid;
  width: 100%;
  height: 100%;
  min-height: 0;
  flex: 1 1 auto;
  grid-template-columns: 292px minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  gap: 18px;
  overflow: hidden;
}

.hyn-doc-sidebar {
  display: flex;
  min-height: 0;
  flex-direction: column;
  border: 1px solid var(--app-surface-border);
  border-radius: 8px;
  background: var(--el-bg-color);
  overflow: hidden;
}

.hyn-doc-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 18px;
  border-bottom: 1px solid var(--app-surface-border);
}

.hyn-doc-brand__mark {
  display: inline-flex;
  width: 42px;
  height: 42px;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  background: var(--el-color-primary);
  color: #fff;
  font-weight: 800;
}

.hyn-doc-brand strong,
.hyn-doc-card h2,
.hyn-doc-section h2,
.hyn-doc-section h3 {
  display: block;
  margin: 0;
  color: var(--app-text-title);
  letter-spacing: 0;
}

.hyn-doc-brand small {
  color: var(--el-text-color-secondary);
}

.hyn-doc-nav {
  display: flex;
  min-height: 0;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 4px;
  padding: 12px;
  overflow-y: auto;
  scrollbar-gutter: stable;
  scrollbar-width: thin;
}

.hyn-doc-nav__item {
  display: grid;
  gap: 2px;
  padding: 11px 12px;
  border-radius: 8px;
  color: var(--el-text-color-secondary);
  transition:
    background-color 0.16s ease,
    color 0.16s ease,
    transform 0.16s ease;
}

.hyn-doc-nav__item span {
  font-size: 14px;
  font-weight: 600;
}

.hyn-doc-nav__item small {
  color: var(--el-text-color-placeholder);
  font-size: 12px;
}

.hyn-doc-nav__item:hover,
.hyn-doc-nav__item.is-active {
  background: var(--app-accent-subtle);
  color: var(--el-color-primary);
}

.hyn-doc-nav__item:hover {
  transform: translateX(2px);
}

.hyn-doc-content {
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  padding-right: 8px;
  padding-bottom: 36px;
  scrollbar-gutter: stable;
  scrollbar-width: thin;
}

.hyn-doc-page {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 16px;
}

.hyn-doc-hero,
.hyn-doc-section,
.hyn-doc-card {
  border: 1px solid var(--app-surface-border);
  border-radius: 8px;
  background: var(--el-bg-color);
}

.hyn-doc-hero {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(260px, 0.85fr);
  gap: 24px;
  padding: 30px;
}

.hyn-doc-hero h1 {
  margin: 8px 0 0;
  color: var(--app-text-title);
  font-size: 34px;
  line-height: 1.2;
  letter-spacing: 0;
}

.hyn-doc-hero p,
.hyn-doc-section p,
.hyn-doc-card p,
.hyn-doc-muted {
  color: var(--el-text-color-secondary);
  line-height: 1.75;
}

.hyn-doc-kicker {
  color: var(--el-color-primary);
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0;
  text-transform: uppercase;
}

.hyn-doc-section {
  content-visibility: auto;
  contain-intrinsic-size: 480px;
  padding: 24px;
}

.hyn-doc-section__heading {
  max-width: 920px;
  margin-bottom: 16px;
}

.hyn-doc-section__heading.is-row {
  display: flex;
  max-width: none;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.hyn-doc-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.hyn-doc-grid.is-four {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.hyn-doc-card {
  padding: 18px;
}

.hyn-doc-link-card {
  display: grid;
  min-height: 156px;
  align-content: start;
  gap: 10px;
  padding: 18px;
  border: 1px solid var(--app-surface-border);
  border-radius: 8px;
  background: var(--el-bg-color);
  transition:
    border-color 0.16s ease,
    box-shadow 0.16s ease,
    transform 0.16s ease;
}

.hyn-doc-link-card:hover {
  border-color: var(--el-color-primary);
  box-shadow: var(--app-shadow-card);
  transform: translateY(-2px);
}

.hyn-doc-link-card strong {
  color: var(--app-text-title);
  font-size: 17px;
}

.hyn-doc-pill-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.hyn-doc-pill-row span {
  padding: 6px 10px;
  border-radius: 999px;
  background: var(--app-accent-subtle);
  color: var(--el-color-primary);
  font-size: 12px;
  font-weight: 700;
}

.hyn-doc-code {
  border: 1px solid var(--app-surface-border);
  border-radius: 8px;
  background: #0f172a;
  overflow: hidden;
}

.hyn-doc-code__bar {
  min-height: 42px;
  padding: 0 12px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.22);
  color: #cbd5e1;
  font-size: 12px;
  font-weight: 700;
  display: flex;
  align-items: center;
}

.hyn-doc-code pre {
  max-height: 420px;
  margin: 0;
  padding: 16px;
  overflow: auto;
  color: #e2e8f0;
  font-size: 13px;
  line-height: 1.7;
  scrollbar-width: thin;
}

.hyn-doc-code code {
  font-family: Consolas, Monaco, 'Courier New', monospace;
  white-space: pre;
}

.hyn-doc-two-column {
  display: grid;
  grid-template-columns: minmax(240px, 0.36fr) minmax(0, 0.64fr);
  gap: 16px;
}

.hyn-doc-two-column.is-even {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.hyn-doc-api-table {
  display: grid;
  border: 1px solid var(--app-surface-border);
  border-radius: 8px;
  overflow: hidden;
}

.hyn-doc-api-table__row {
  display: grid;
  grid-template-columns: 180px 220px minmax(0, 1fr);
  min-height: 50px;
  align-items: center;
  border-top: 1px solid var(--app-surface-border);
  background: var(--el-bg-color);
}

.hyn-doc-api-table__row:first-child {
  border-top: 0;
}

.hyn-doc-api-table__row.is-head {
  background: var(--app-surface-muted);
  color: var(--app-text-title);
  font-weight: 800;
}

.hyn-doc-api-table__row code,
.hyn-doc-api-table__row span,
.hyn-doc-api-table__row p {
  min-width: 0;
  margin: 0;
  padding: 12px;
  line-height: 1.6;
}

.hyn-doc-api-table__row code {
  color: var(--el-color-primary);
  font-family: Consolas, Monaco, 'Courier New', monospace;
}

.hyn-doc-api-table__row p {
  color: var(--el-text-color-secondary);
}

.hyn-doc-demo-frame {
  height: 360px;
  min-height: 0;
}

.hyn-doc-status {
  display: inline-flex;
  min-width: 48px;
  justify-content: center;
  padding: 3px 8px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
}

.hyn-doc-status.is-success {
  background: #dcfce7;
  color: #166534;
}

.hyn-doc-status.is-info {
  background: #dbeafe;
  color: #1d4ed8;
}

.hyn-doc-status.is-muted {
  background: #f1f5f9;
  color: #64748b;
}

@media (max-width: 1280px) {
  .hyn-doc-grid,
  .hyn-doc-grid.is-four {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 1100px) {
  .hyn-doc-shell {
    grid-template-columns: 1fr;
    grid-template-rows: auto minmax(0, 1fr);
  }

  .hyn-doc-sidebar {
    max-height: 260px;
  }

  .hyn-doc-nav {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .hyn-doc-hero,
  .hyn-doc-two-column,
  .hyn-doc-two-column.is-even {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 720px) {
  .hyn-doc-nav,
  .hyn-doc-grid,
  .hyn-doc-grid.is-four {
    grid-template-columns: 1fr;
  }

  .hyn-doc-hero,
  .hyn-doc-section {
    padding: 20px;
  }

  .hyn-doc-hero h1 {
    font-size: 26px;
  }

  .hyn-doc-api-table__row,
  .hyn-doc-api-table__row.is-head {
    grid-template-columns: 1fr;
  }
}
</style>
