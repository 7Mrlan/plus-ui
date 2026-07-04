import { Clock, Grid, Stamp, TrendCharts } from '@element-plus/icons-vue';
import type { WorkspaceMetric, WorkspaceMetricValues } from '../types';
import type { I18nKey } from '@/utils/i18n';

/** 工作台指标的原始来源数据，字段只来自当前已确认接口和前端可计算结果。 */
interface WorkspaceMetricSource {
  applicationTotal: number;
  loadedApplicationCount: number;
  todayVisitCount: number;
  pendingCount: number;
}

type Translate = (key: I18nKey | string) => string;

/**
 * 创建首页指标动画的初始值，保证每次进入首页都能从 0 开始计数。
 */
export function createEmptyMetricValues(): WorkspaceMetricValues {
  // 动画从统一零值开始，避免新增指标时遗漏初始值导致模板出现 undefined。
  return {
    total: 0,
    online: 0,
    todayVisits: 0,
    pending: 0
  };
}

/**
 * 根据真实接口数据生成首页指标配置，不展示后端无法确认的假指标。
 */
export function buildWorkspaceMetrics(source: WorkspaceMetricSource, translate: Translate): WorkspaceMetric[] {
  return [
    {
      key: 'total',
      label: translate('app.workspace.applicationTotal'),
      value: source.applicationTotal,
      caption: translate('app.workspace.currentAccessible'),
      tone: 'blue',
      icon: Grid
    },
    {
      key: 'online',
      label: translate('app.workspace.online'),
      value: source.loadedApplicationCount,
      caption: translate('app.workspace.fromApplicationList'),
      tone: 'green',
      icon: TrendCharts
    },
    {
      key: 'todayVisits',
      label: translate('app.workspace.todayVisits'),
      value: source.todayVisitCount,
      caption: translate('app.workspace.countedByVisitRecords'),
      tone: 'orange',
      icon: Clock
    },
    {
      key: 'pending',
      label: translate('app.workspace.pendingReview'),
      value: source.pendingCount,
      caption: translate('app.workspace.pendingApiStatus'),
      tone: 'violet',
      icon: Stamp
    }
  ];
}
