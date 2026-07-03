<template>
  <div class="route-loading-fallback" role="status" aria-live="polite" :aria-label="t('app.aria.pageLoading')">
    <div class="route-loading-fallback__search">
      <span class="route-loading-fallback__line is-title"></span>
      <span class="route-loading-fallback__line"></span>
      <span class="route-loading-fallback__line is-short"></span>
    </div>
    <div class="route-loading-fallback__toolbar">
      <span class="route-loading-fallback__line is-heading"></span>
      <span class="route-loading-fallback__button"></span>
      <span class="route-loading-fallback__button is-muted"></span>
      <span class="route-loading-fallback__button is-icon"></span>
    </div>
    <div class="route-loading-fallback__table">
      <span v-for="index in 16" :key="index" class="route-loading-fallback__row"></span>
    </div>
  </div>
</template>

<script setup name="RouteLoadingFallback" lang="ts">
import { useAppI18n } from '@/utils/i18n';

const { t } = useAppI18n();
</script>

<style lang="scss" scoped>
.route-loading-fallback {
  position: absolute;
  inset: 0;
  z-index: 8;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 14px;
  width: 100%;
  height: 100%;
  min-height: 0;
  padding: 0;
  overflow: hidden;
  pointer-events: auto;
  user-select: none;
  background: var(--app-shell-bg);
}

.route-loading-fallback__search,
.route-loading-fallback__toolbar,
.route-loading-fallback__table {
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  background: var(--el-bg-color-overlay);
  box-shadow: 0 8px 24px rgb(15 23 42 / 5%);
}

.route-loading-fallback__search {
  display: grid;
  grid-template-columns: 1.2fr 1fr 160px;
  gap: 16px;
  padding: 18px;
}

.route-loading-fallback__toolbar {
  display: grid;
  grid-template-columns: minmax(180px, 1fr) 96px 96px 40px;
  gap: 12px;
  align-items: center;
  padding: 16px 18px;
}

.route-loading-fallback__table {
  display: grid;
  flex: 1 1 auto;
  grid-template-rows: repeat(16, minmax(42px, 1fr));
  gap: 1px;
  min-height: 0;
  padding: 0;
  overflow: hidden;
}

.route-loading-fallback__line,
.route-loading-fallback__button,
.route-loading-fallback__row {
  position: relative;
  display: block;
  overflow: hidden;
  min-height: 16px;
  border-radius: 6px;
  background: var(--el-fill-color-light);
}

.route-loading-fallback__line::after,
.route-loading-fallback__button::after,
.route-loading-fallback__row::after {
  position: absolute;
  inset: 0;
  content: '';
  background: linear-gradient(90deg, transparent 0%, var(--el-fill-color-lighter) 46%, transparent 92%);
  transform: translate3d(-100%, 0, 0);
  animation: route-loading-shimmer 1.1s linear infinite;
}

.route-loading-fallback__line.is-title {
  min-height: 20px;
}

.route-loading-fallback__line.is-short {
  max-width: 120px;
}

.route-loading-fallback__line.is-heading {
  max-width: 240px;
  min-height: 22px;
}

.route-loading-fallback__button {
  min-height: 32px;
}

.route-loading-fallback__button.is-icon {
  width: 40px;
}

.route-loading-fallback__button.is-muted {
  opacity: 0.75;
}

.route-loading-fallback__row {
  min-height: 42px;
  border-radius: 0;
  background-color: var(--el-bg-color-overlay);
}

@keyframes route-loading-shimmer {
  to {
    transform: translate3d(100%, 0, 0);
  }
}

@media (max-width: 768px) {
  .route-loading-fallback {
    inset: 0;
  }

  .route-loading-fallback__search,
  .route-loading-fallback__toolbar {
    grid-template-columns: 1fr;
  }
}

@media (prefers-reduced-motion: reduce) {
  .route-loading-fallback__line::after,
  .route-loading-fallback__button::after,
  .route-loading-fallback__row::after {
    animation: none;
    display: none;
  }
}
</style>
