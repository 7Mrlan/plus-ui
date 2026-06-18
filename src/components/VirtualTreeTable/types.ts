import type { CSSProperties } from 'vue';

export type VirtualTreeTableKey = string | number;

export type VirtualTreeTableAlign = 'left' | 'center' | 'right';

export interface VirtualTreeTableColumn<TRow> {
  key: string;
  title: string;
  field?: Extract<keyof TRow, string>;
  width?: number;
  minWidth?: number;
  align?: VirtualTreeTableAlign;
  tree?: boolean;
  sticky?: 'right';
  slot?: string;
}

export interface VirtualTreeTableRow<TRow> {
  key: VirtualTreeTableKey;
  row: TRow;
  depth: number;
  hasChildren: boolean;
  expanded: boolean;
}

export interface VirtualTreeTableSlotScope<TRow> {
  row: TRow;
  treeRow: VirtualTreeTableRow<TRow>;
  value: unknown;
}

export interface VirtualTreeTableExpose {
  measure: () => void;
  scrollToIndex: (index: number) => void;
}

export type VirtualTreeTableColumnStyle = CSSProperties;
