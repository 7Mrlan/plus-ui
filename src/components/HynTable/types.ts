import type { Component, CSSProperties } from 'vue';

export type HynTableKey = string | number;

export type HynTableAlign = 'left' | 'center' | 'right';

export type HynTableActionType = 'primary' | 'success' | 'warning' | 'danger' | 'info';

export interface HynTableAction<TRow> {
  key: string;
  label: string;
  icon: Component | string;
  type?: HynTableActionType;
  permissions?: string[];
  visible?: (row: TRow) => boolean;
  disabled?: boolean | ((row: TRow) => boolean);
  onClick: (row: TRow) => void | Promise<void>;
}

export interface HynTableColumn<TRow> {
  key: string;
  title: string;
  field?: Extract<keyof TRow, string>;
  width?: number;
  minWidth?: number;
  align?: HynTableAlign;
  sticky?: 'right';
  slot?: string;
  /** 操作按钮配置，默认由 HYN 内置 Element Plus Tooltip/Button 渲染。 */
  actions?: HynTableAction<TRow>[];
  /** 操作列按钮数量，HYN 会据此计算稳定列宽，避免业务页手写宽度。 */
  actionCount?: number;
}

export interface HynTableSelectionChange<TRow> {
  row: TRow;
  selected: boolean;
  selectedRowKeys: HynTableKey[];
}

export interface HynTableSelectAllChange<TRow> {
  selected: boolean;
  rows: TRow[];
  selectedRowKeys: HynTableKey[];
}

export interface HynTableSlotScope<TRow> {
  row: TRow;
  rowIndex: number;
  value: unknown;
}

export interface HynTableExpose {
  measure: () => void;
  scrollToIndex: (index: number) => void;
}

export type HynTableColumnStyle = CSSProperties;
