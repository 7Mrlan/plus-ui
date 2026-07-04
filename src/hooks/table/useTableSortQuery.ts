import type { Ref } from 'vue';

type TableSortOrder = 'ascending' | 'descending' | null;
type TableResolvedSortOrder = Exclude<TableSortOrder, null>;

/** 当前表格排序状态，字段名和排序方向会同步到后端查询参数。 */
interface TableSortState {
  prop: string;
  order: TableSortOrder;
}

/** Element Plus 表格暴露的排序方法最小契约，用于重置后恢复默认排序 UI。 */
interface SortableTableExpose {
  sort: (prop: string, order: TableResolvedSortOrder) => void;
}

/** 表格排序查询配置，调用方决定查询对象、默认排序和刷新动作。 */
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
    // 有表格实例时先同步 Element Plus 表头排序状态；没有实例时直接触发业务查询。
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
