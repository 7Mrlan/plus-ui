import type { CSSProperties } from 'vue';

export type HynVirtualTreeTableKey = string | number;

export type HynVirtualTreeTableAlign = 'left' | 'center' | 'right';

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
