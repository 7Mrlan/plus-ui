<template>
  <article class="workspace-metric-card" :class="`workspace-metric-card--${metric.tone}`">
    <div class="workspace-metric-card__content">
      <span class="workspace-metric-card__label">{{ metric.label }}</span>
      <strong>{{ value }}</strong>
      <span class="workspace-metric-card__caption">{{ metric.caption }}</span>
    </div>
    <span class="workspace-metric-card__icon" aria-hidden="true">
      <el-icon>
        <component :is="metric.icon" />
      </el-icon>
    </span>
  </article>
</template>

<script setup lang="ts">
import type { WorkspaceMetric } from '../types';

defineProps<{
  /** 指标配置，包含标签、图标、色调和说明文案。 */
  metric: WorkspaceMetric;
  /** 指标数值，父级负责计算和动画后的最终展示值。 */
  value: number;
}>();
</script>

<style scoped lang="scss">
.workspace-metric-card {
  --metric-color: #0a84ff;
  --metric-soft: rgb(10 132 255 / 11%);
  --metric-ring: rgb(10 132 255 / 22%);

  position: relative;
  display: flex;
  min-height: 108px;
  overflow: hidden;
  padding: 18px;
  border: 1px solid rgb(16 24 40 / 8%);
  border-radius: 18px;
  background:
    linear-gradient(180deg, rgb(255 255 255 / 94%), rgb(255 255 255 / 74%)),
    linear-gradient(135deg, transparent 0%, var(--metric-soft) 100%);
  box-shadow:
    0 18px 42px rgb(28 39 64 / 8%),
    inset 0 1px 0 rgb(255 255 255 / 76%);
  backdrop-filter: blur(18px);
  transition:
    transform 0.22s cubic-bezier(0.2, 0.8, 0.2, 1),
    box-shadow 0.22s cubic-bezier(0.2, 0.8, 0.2, 1),
    border-color 0.22s cubic-bezier(0.2, 0.8, 0.2, 1);

  &::after {
    position: absolute;
    inset: auto 16px 12px;
    height: 2px;
    border-radius: 999px;
    content: '';
    background: linear-gradient(90deg, var(--metric-color), transparent);
    opacity: 0.72;
    transform: scaleX(0);
    transform-origin: left;
    animation: metric-line 0.68s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
  }

  &:hover {
    border-color: var(--metric-ring);
    box-shadow:
      0 22px 52px rgb(28 39 64 / 12%),
      0 0 0 4px var(--metric-soft),
      inset 0 1px 0 rgb(255 255 255 / 82%);
    transform: translateY(-4px);
  }
}

.workspace-metric-card--blue {
  --metric-color: #0a84ff;
  --metric-soft: rgb(10 132 255 / 14%);
  --metric-ring: rgb(10 132 255 / 24%);
}

.workspace-metric-card--green {
  --metric-color: #30d158;
  --metric-soft: rgb(48 209 88 / 14%);
  --metric-ring: rgb(48 209 88 / 24%);
}

.workspace-metric-card--orange {
  --metric-color: #ff9f0a;
  --metric-soft: rgb(255 159 10 / 16%);
  --metric-ring: rgb(255 159 10 / 24%);
}

.workspace-metric-card--violet {
  --metric-color: #bf5af2;
  --metric-soft: rgb(191 90 242 / 16%);
  --metric-ring: rgb(191 90 242 / 24%);
}

.workspace-metric-card__content {
  position: relative;
  z-index: 1;
  display: grid;
  gap: 5px;
}

.workspace-metric-card__label,
.workspace-metric-card__caption {
  color: #667085;
  font-size: 13px;
  line-height: 1.35;
}

.workspace-metric-card strong {
  color: #101828;
  font-size: clamp(26px, 2.4vw, 34px);
  font-weight: 760;
  line-height: 1.05;
}

.workspace-metric-card__icon {
  position: absolute;
  top: 18px;
  right: 18px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  border-radius: 16px;
  background: var(--metric-soft);
  color: var(--metric-color);

  .el-icon {
    font-size: 24px;
  }
}

@keyframes metric-line {
  to {
    transform: scaleX(1);
  }
}

:global(html.dark) .workspace-metric-card {
  border-color: rgb(255 255 255 / 10%);
  background:
    linear-gradient(180deg, rgb(30 41 59 / 86%), rgb(15 23 42 / 78%)),
    linear-gradient(135deg, transparent 0%, var(--metric-soft) 100%);
  box-shadow:
    0 18px 42px rgb(0 0 0 / 24%),
    inset 0 1px 0 rgb(255 255 255 / 8%);
}

:global(html.dark) .workspace-metric-card strong {
  color: #f8fafc;
}

:global(html.dark) .workspace-metric-card__label,
:global(html.dark) .workspace-metric-card__caption {
  color: #a6b1c2;
}
</style>
