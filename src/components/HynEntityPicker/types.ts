import type { HynVirtualTableColumn } from '@/components/HynVirtualTable/types';
import type { PageResult } from '@/api/types';

export type HynEntityKey = string | number;

export type HynEntityModelValue = HynEntityKey | HynEntityKey[] | undefined | null;

export interface HynEntityPageQuery {
  pageNum?: number;
  pageSize?: number;
}

export interface HynEntityAdapter<TRow, TQuery extends HynEntityPageQuery = HynEntityPageQuery> {
  fetchPage: (query: TQuery) => Promise<PageResult<TRow>>;
  fetchByKeys: (keys: HynEntityKey[]) => Promise<TRow[]>;
  getKey: (row: TRow) => HynEntityKey;
  getLabel: (row: TRow) => string;
  getDisabled?: (row: TRow) => boolean;
  createInitialQuery: () => TQuery;
}

export interface HynEntitySearchField<TQuery extends HynEntityPageQuery = HynEntityPageQuery> {
  key: Extract<keyof TQuery, string>;
  label: string;
  placeholder: string;
}

export interface HynEntityRemoteOption {
  value: HynEntityKey;
  label: string;
  disabled: boolean;
}

export type HynEntityPickerColumn<TRow> = HynVirtualTableColumn<TRow>;
