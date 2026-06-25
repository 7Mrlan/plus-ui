import type { Component, CSSProperties } from 'vue';
import type { UserOAuthAppVO } from '@/api/sso/userOauthApp/types';

/** 工作台指标卡的视觉语义色，不承载业务状态判断。 */
export type WorkspaceMetricTone = 'blue' | 'green' | 'orange' | 'violet';

/** 工作台首页当前展示的指标键。 */
export type WorkspaceMetricKey = 'total' | 'online' | 'todayVisits' | 'pending';

/** 工作台应用卡片来源类型，用于区分最近访问、收藏和全部目录。 */
export type WorkspaceAppCardVariant = 'recent' | 'favorite' | 'catalog';

/** 工作台顶部指标卡展示数据。 */
export interface WorkspaceMetric {
  /** 指标键，必须来自当前工作台支持的指标集合。 */
  key: WorkspaceMetricKey;
  /** 指标展示名称。 */
  label: string;
  /** 指标数值，已由页面逻辑按当前应用列表计算。 */
  value: number;
  /** 指标辅助说明文案。 */
  caption: string;
  /** 指标视觉语义色。 */
  tone: WorkspaceMetricTone;
  /** 指标图标组件。 */
  icon: Component;
}

/** 工作台应用分类筛选项。 */
export interface WorkspaceCategoryOption {
  /** 分类筛选值，`all` 通常代表不过滤。 */
  value: string;
  /** 分类展示名称。 */
  label: string;
  /** 当前分类下的应用数量。 */
  count: number;
}

/** 工作台页面本地聚合状态。 */
export interface WorkspaceDashboardState {
  /** 应用列表是否正在加载。 */
  loading: boolean;
  /** 应用列表加载失败时展示的错误信息。 */
  errorMessage: string;
  /** 当前用户可见的全部应用。 */
  allApplications: UserOAuthAppVO[];
  /** 最近访问应用列表。 */
  recentApps: UserOAuthAppVO[];
  /** 用户收藏应用列表。 */
  favoriteApps: UserOAuthAppVO[];
  /** 当前用户可见应用总数。 */
  applicationTotal: number;
}

/** 工作台指标键到数值的映射，供指标卡批量生成。 */
export type WorkspaceMetricValues = Record<WorkspaceMetricKey, number>;

/** 应用卡片进入动画延迟的 CSS 变量类型。 */
export type CardDelayStyle = Record<'--card-delay', string>;

/** 应用 Logo 渐变和阴影使用的 CSS 变量集合。 */
export interface LogoStyle extends CSSProperties {
  /** 应用标识图形的主色变量。 */
  '--app-logo-color': string;
  /** Logo 柔和背景色。 */
  '--app-logo-soft': string;
  /** Logo 外圈描边色。 */
  '--app-logo-ring': string;
  /** Logo 阴影颜色。 */
  '--app-logo-shadow': string;
}
