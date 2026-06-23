import type { CSSProperties } from 'vue';
import type { HynTableAction } from '@/components/HynTable/types';

export type HynVirtualTableKey = string | number;

export type HynVirtualTableAlign = 'left' | 'center' | 'right';

export type HynVirtualTableHeight = string | number;

export interface HynVirtualTableColumn<TRow> {
  key: string;
  title: string;
  field?: Extract<keyof TRow, string>;
  /** 固定列宽，效果接近 el-table-column width。 */
  width?: number;
  /** 最小列宽，fit 模式下会参与剩余宽度分配，效果接近 el-table-column min-width。 */
  minWidth?: number;
  align?: HynVirtualTableAlign;
  sticky?: 'right';
  slot?: string;
  /** 操作按钮配置，默认由 HYN 内置 Element Plus Tooltip/Button 渲染。 */
  actions?: HynTableAction<TRow>[];
  /** 操作列按钮数量，HYN 会据此计算稳定列宽，避免业务页手写宽度。 */
  actionCount?: number;
}

export type HynVirtualTableRowDisabled<TRow> = (row: TRow) => boolean;

export interface HynVirtualTableSelectionChange<TRow> {
  row: TRow;
  selected: boolean;
  selectedRowKeys: HynVirtualTableKey[];
}

export interface HynVirtualTableSelectAllChange<TRow> {
  selected: boolean;
  rows: TRow[];
  selectedRowKeys: HynVirtualTableKey[];
}

export interface HynVirtualTableSlotScope<TRow> {
  row: TRow;
  rowIndex: number;
  value: unknown;
  column: HynVirtualTableColumn<TRow>;
}

export interface HynVirtualTableExpose {
  measure: () => void;
  scrollToIndex: (index: number) => void;
}

export type HynVirtualTableColumnStyle = CSSProperties;
