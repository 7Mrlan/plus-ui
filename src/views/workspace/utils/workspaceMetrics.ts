import { Clock, Grid, Stamp, TrendCharts } from '@element-plus/icons-vue';
import type { WorkspaceMetric, WorkspaceMetricValues } from '../types';

interface WorkspaceMetricSource {
  applicationTotal: number;
  loadedApplicationCount: number;
  todayVisitCount: number;
  pendingCount: number;
}

/**
 * 创建首页指标动画的初始值，保证每次进入首页都能从 0 开始计数。
 */
export function createEmptyMetricValues(): WorkspaceMetricValues {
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
export function buildWorkspaceMetrics(source: WorkspaceMetricSource): WorkspaceMetric[] {
  return [
    {
      key: 'total',
      label: '应用总数',
      value: source.applicationTotal,
      caption: '当前可访问',
      tone: 'blue',
      icon: Grid
    },
    {
      key: 'online',
      label: '已上线',
      value: source.loadedApplicationCount,
      caption: '来自应用清单',
      tone: 'green',
      icon: TrendCharts
    },
    {
      key: 'todayVisits',
      label: '今日访问',
      value: source.todayVisitCount,
      caption: '按访问记录统计',
      tone: 'orange',
      icon: Clock
    },
    {
      key: 'pending',
      label: '待审核',
      value: source.pendingCount,
      caption: '接口待补充状态',
      tone: 'violet',
      icon: Stamp
    }
  ];
}
