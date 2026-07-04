import { ref, type Ref } from 'vue';
import { createEmptyMetricValues } from '../utils/workspaceMetrics';
import type { WorkspaceMetric, WorkspaceMetricValues } from '../types';

const metricAnimationDuration = 760;

const easeOutCubic = (progress: number): number => {
  return 1 - Math.pow(1 - progress, 3);
};

/** 读取系统减少动态效果偏好，SSR 或不支持 matchMedia 时按允许动画处理。 */
const prefersReducedMotion = (): boolean => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};

/** 从指标配置中提取动画目标值，保持缺失指标从统一空值结构开始补齐。 */
const readMetricTargets = (metrics: WorkspaceMetric[]): WorkspaceMetricValues => {
  return metrics.reduce<WorkspaceMetricValues>(
    (result, metric) => ({
      ...result,
      [metric.key]: metric.value
    }),
    createEmptyMetricValues()
  );
};

/**
 * 管理首页指标计数动画，动画只使用 requestAnimationFrame 和数值更新。
 */
export function useWorkspaceMetricAnimation(metrics: Ref<WorkspaceMetric[]>) {
  const animatedMetricValues = ref<WorkspaceMetricValues>(createEmptyMetricValues());
  let metricAnimationFrame = 0;

  /** 播放首页指标计数动画；再次播放前会取消旧帧，避免路由切换或刷新造成 RAF 叠加。 */
  const playMetricAnimation = (): void => {
    const targets = readMetricTargets(metrics.value);
    window.cancelAnimationFrame(metricAnimationFrame);
    if (prefersReducedMotion()) {
      animatedMetricValues.value = targets;
      return;
    }
    animatedMetricValues.value = createEmptyMetricValues();
    const startTime = window.performance.now();
    const tick = (currentTime: number): void => {
      const progress = Math.min((currentTime - startTime) / metricAnimationDuration, 1);
      const easedProgress = easeOutCubic(progress);
      // 只更新数字 ref，不触碰 DOM；浏览器渲染节奏由 requestAnimationFrame 控制。
      animatedMetricValues.value = {
        total: Math.round(targets.total * easedProgress),
        online: Math.round(targets.online * easedProgress),
        todayVisits: Math.round(targets.todayVisits * easedProgress),
        pending: Math.round(targets.pending * easedProgress)
      };
      if (progress < 1) {
        metricAnimationFrame = window.requestAnimationFrame(tick);
      }
    };
    metricAnimationFrame = window.requestAnimationFrame(tick);
  };

  /** 停止指标动画，KeepAlive 切出或组件卸载时避免后台 RAF 继续写 ref。 */
  const stopMetricAnimation = (): void => {
    window.cancelAnimationFrame(metricAnimationFrame);
  };

  return {
    animatedMetricValues,
    playMetricAnimation,
    stopMetricAnimation
  };
}
