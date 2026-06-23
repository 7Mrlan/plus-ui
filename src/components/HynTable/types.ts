import type { Component, CSSProperties } from 'vue';

export type HynTableKey = string | number;

export type HynTableAlign = 'left' | 'center' | 'right';

export type HynTableColumnType = 'selection' | 'index' | 'text' | 'date' | 'actions';

export type HynTableActionType = 'primary' | 'success' | 'warning' | 'danger' | 'info';

export type HynTableSortOrder = 'ascending' | 'descending' | null;

export type HynTableResolvedSortOrder = Exclude<HynTableSortOrder, null>;

export type HynTableSortable = boolean | 'custom';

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

export interface HynTableFormatterContext<TRow> {
  row: TRow;
  rowIndex: number;
  value: unknown;
}

export type HynTableFormatter<TRow> = (context: HynTableFormatterContext<TRow>) => string | number | null | undefined;

export interface HynTableColumn<TRow> {
  key: string;
  label: string;
  prop?: Extract<keyof TRow, string>;
  type?: HynTableColumnType;
  width?: string | number;
  minWidth?: string | number;
  align?: HynTableAlign;
  fixed?: boolean | 'left' | 'right';
  slot?: string;
  tooltip?: boolean;
  dateFormat?: string;
  sortable?: HynTableSortable;
  sortOrders?: HynTableSortOrder[];
  formatter?: HynTableFormatter<TRow>;
  actions?: HynTableAction<TRow>[];
}

export interface HynTableSelectionChange<TRow> {
  selectedRows: TRow[];
  selectedRowKeys: HynTableKey[];
}

export interface HynTableSlotScope<TRow> {
  row: TRow;
  rowIndex: number;
  value: unknown;
  column: HynTableColumn<TRow>;
}

export interface HynTableSortState {
  prop: string;
  order: HynTableSortOrder;
}

export interface HynTableSortChange<TRow> extends HynTableSortState {
  column?: unknown;
  row?: TRow;
}

export interface HynTableExpose {
  clearSelection: () => void;
  toggleRowSelection: (row: unknown, selected?: boolean) => void;
  sort: (prop: string, order: HynTableResolvedSortOrder) => void;
}

export type HynTableColumnStyle = CSSProperties;
