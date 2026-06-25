import type { CSSProperties } from 'vue';
import type { HynTableAction } from '../HynTable/types';

export type HynVirtualTreeTableKey = string | number;

export type HynVirtualTreeTableAlign = 'left' | 'center' | 'right';

export type HynVirtualTreeTableHeight = string | number;

export interface HynVirtualTreeTableColumn<TRow> {
  key: string;
  title: string;
  field?: Extract<keyof TRow, string>;
  width?: number;
  minWidth?: number;
  align?: HynVirtualTreeTableAlign;
  tree?: boolean;
  sticky?: 'right';
  slot?: string;
  /** 操作按钮配置，默认由 HYN 内置 Element Plus Tooltip/Button 渲染。 */
  actions?: HynTableAction<TRow>[];
  /** 操作列按钮数量，HYN 会据此计算稳定列宽，避免业务页手写宽度。 */
  actionCount?: number;
}

export interface HynVirtualTreeTableRow<TRow> {
  key: HynVirtualTreeTableKey;
  row: TRow;
  depth: number;
  hasChildren: boolean;
  expanded: boolean;
  loading?: boolean;
  loadError?: string;
}

export interface HynVirtualTreeTableSlotScope<TRow> {
  row: TRow;
  treeRow: HynVirtualTreeTableRow<TRow>;
  value: unknown;
}

export interface HynVirtualTreeTableExpose {
  measure: () => void;
  scrollToIndex: (index: number) => void;
}

export type HynVirtualTreeTableColumnStyle = CSSProperties;
