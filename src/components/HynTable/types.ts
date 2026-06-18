import type { CSSProperties } from 'vue';

export type HynTableKey = string | number;

export type HynTableAlign = 'left' | 'center' | 'right';

export interface HynTableColumn<TRow> {
  key: string;
  title: string;
  field?: Extract<keyof TRow, string>;
  width?: number;
  minWidth?: number;
  align?: HynTableAlign;
  sticky?: 'right';
  slot?: string;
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
