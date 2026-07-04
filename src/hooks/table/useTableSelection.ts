/**
 * 判断行标识是否可以安全收集到批量操作列表中。
 */
const isSelectableId = (value: unknown): value is string | number => {
  return typeof value === 'string' || typeof value === 'number';
};

/**
 * 跟踪表格选中行，并推导列表页按钮禁用状态。
 */
export function useTableSelection<T, ID extends string | number = string | number>(getRowId: (row: T) => ID) {
  const ids = ref<ID[]>([]);
  const selectedRows = ref<T[]>([]);
  const single = ref(true);
  const multiple = ref(true);

  const handleSelectionChange = (selection: T[]) => {
    selectedRows.value = selection;
    // Element Plus 传回完整行；批量操作只需要稳定主键，非字符串/数字主键不进入提交列表。
    ids.value = selection.map(getRowId).filter(isSelectableId) as ID[];
    single.value = selection.length !== 1;
    multiple.value = selection.length === 0;
  };

  const clearSelection = () => {
    selectedRows.value = [];
    ids.value = [];
    single.value = true;
    multiple.value = true;
  };

  return {
    ids,
    selectedRows,
    single,
    multiple,
    handleSelectionChange,
    clearSelection
  };
}
