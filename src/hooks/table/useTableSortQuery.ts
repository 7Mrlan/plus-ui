import type { Ref } from 'vue';

type TableSortOrder = 'ascending' | 'descending' | null;
type TableResolvedSortOrder = Exclude<TableSortOrder, null>;

interface TableSortState {
  prop: string;
  order: TableSortOrder;
}

interface SortableTableExpose {
  sort: (prop: string, order: TableResolvedSortOrder) => void;
}

interface UseTableSortQueryOptions<T extends { orderByColumn?: string; isAsc?: string | null }> {
  queryParams: Ref<T>;
  defaultSort: TableSortState;
  tableRef?: Ref<SortableTableExpose | undefined>;
  onSortChange?: () => void;
}

/**
 * 将 Element Plus 表格排序事件同步到后端查询参数。
 */
export function useTableSortQuery<T extends { orderByColumn?: string; isAsc?: string | null }>(
  options: UseTableSortQueryOptions<T>
) {
  const { queryParams, defaultSort: initialSort, tableRef, onSortChange } = options;
  const defaultSort = ref<TableSortState>({ ...initialSort });

  const handleSortChange = (column: { prop: string; order: TableSortOrder }) => {
    queryParams.value.orderByColumn = column.prop as T['orderByColumn'];
    queryParams.value.isAsc = column.order as T['isAsc'];
    onSortChange?.();
  };

  const resetSort = () => {
    queryParams.value.orderByColumn = defaultSort.value.prop as T['orderByColumn'];
    queryParams.value.isAsc = defaultSort.value.order as T['isAsc'];
    if (tableRef?.value && defaultSort.value.order) {
      tableRef.value.sort(defaultSort.value.prop, defaultSort.value.order);
      return;
    }
    onSortChange?.();
  };

  return {
    defaultSort,
    handleSortChange,
    resetSort
  };
}
