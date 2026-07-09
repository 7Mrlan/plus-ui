import type { CSSProperties } from 'vue';
import type { UserOAuthAppVO } from '@/api/sso/userOauthApp/types';
import type { LogoStyle, WorkspaceCategoryOption } from '@/views/workspace/types';

/** 应用切换页分类图标语义，仅用于本页展示。 */
export type ApplicationSwitchCategoryIcon = 'all' | 'office' | 'dev' | 'default';

/** 应用切换页分类筛选项。 */
export interface ApplicationSwitchCategory extends WorkspaceCategoryOption {
  /** 分类按钮使用的图标语义。 */
  icon: ApplicationSwitchCategoryIcon;
}

/** 应用卡片内联 CSS 变量，集中承载品牌色。 */
export interface ApplicationSwitchCardStyle extends LogoStyle, CSSProperties {}

/** 应用切换页卡片视图模型，模板只消费预计算后的稳定字段。 */
export interface ApplicationSwitchCardView {
  /** Vue key 和提交中的稳定应用标识。 */
  key: string;
  /** 原始后端应用关系对象，点击启动时按原契约提交。 */
  app: UserOAuthAppVO;
  /** 应用展示名称。 */
  name: string;
  /** 应用说明或分类名称。 */
  description: string;
  /** 最近访问时间说明。 */
  recentCaption: string;
  /** 归一化后的分类值。 */
  categoryValue: string;
  /** 分类展示名称。 */
  categoryLabel: string;
  /** 应用图标展示地址。 */
  iconUrl?: string;
  /** 无图标时使用的短文本标识。 */
  logoText: string;
  /** 卡片品牌色 CSS 变量。 */
  logoStyle: ApplicationSwitchCardStyle;
  /** 搜索预计算文本，避免输入时重复拼接字段。 */
  searchText: string;
}

/** 应用切换页轻量 toast 语义。 */
export type ApplicationSwitchToastTone = 'success' | 'error' | 'info';

/** 应用切换页 toast 数据。 */
export interface ApplicationSwitchToast {
  /** 本地递增主键。 */
  id: number;
  /** 视觉语义。 */
  tone: ApplicationSwitchToastTone;
  /** 已国际化后的展示文案。 */
  message: string;
}

/** 应用切换页固定布局指标，保证最近访问和全部应用卡片宽度一致。 */
export interface ApplicationSwitchLayoutMetrics {
  /** 桌面端卡片固定宽度。 */
  cardWidth: number;
  /** 卡片固定高度，供虚拟列表估算。 */
  cardHeight: number;
  /** 卡片横纵间距。 */
  gap: number;
  /** 虚拟滚动可视区外预渲染条目数。 */
  overscan: number;
}
