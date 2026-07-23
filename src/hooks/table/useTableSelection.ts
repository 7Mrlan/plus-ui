/**
 * 判断行标识是否可以安全收集到批量操作列表中。
 */
const isSelectableId = (value: unknown): value is string | number => {
  return typeof value === 'string' || typeof value === 'number';
};

/** 表格组件的受控选择载荷，适配 HynTable 的跨页主键协议。 */
interface TableSelectionPayload<TRow, ID extends string | number> {
  /** 当前已加载且已选中的行。 */
  selectedRows: TRow[];
  /** 受控选中主键，包含未加载分页的已选主键。 */
  selectedRowKeys: ID[];
}

/** 判断是否为表格受控选择载荷。 */
const isTableSelectionPayload = <TRow, ID extends string | number>(
  value: TRow[] | TableSelectionPayload<TRow, ID>
): value is TableSelectionPayload<TRow, ID> => {
  return !Array.isArray(value);
};

/** 跟踪表格选中行，并推导列表页按钮禁用状态。 */
export function useTableSelection<T, ID extends string | number = string | number>(getRowId: (row: T) => ID) {
  const ids = ref<ID[]>([]);
  const selectedRows = shallowRef<T[]>([]);
  const single = ref(true);
  const multiple = ref(true);

  /** 在已缓存行和当前事件行之间合并已选实体，保留跨页业务所需的行上下文。 */
  const mergeSelectedRows = (rows: T[], selectedIds: ID[]): T[] => {
    const selectedIdSet = new Set(selectedIds.map(id => String(id)));
    const rowById = new Map<string, T>();

    selectedRows.value.forEach(row => {
      const rowId = getRowId(row);
      if (selectedIdSet.has(String(rowId))) {
        rowById.set(String(rowId), row);
      }
    });
    rows.forEach(row => {
      const rowId = getRowId(row);
      if (selectedIdSet.has(String(rowId))) {
        rowById.set(String(rowId), row);
      }
    });

    return [...rowById.values()];
  };

  /** 将当前选择写入批量操作状态，键列表是跨页选择的唯一事实来源。 */
  const applySelection = (rows: T[], selectedIds: ID[]): void => {
    const normalizedIds = selectedIds.filter(isSelectableId) as ID[];
    ids.value = normalizedIds;
    selectedRows.value = mergeSelectedRows(rows, normalizedIds);
    single.value = normalizedIds.length !== 1;
    multiple.value = normalizedIds.length === 0;
  };

  /** 接收原生表格行数组或 HynTable 受控载荷，后者会保留未加载页的选中主键。 */
  const handleSelectionChange = (selection: T[] | TableSelectionPayload<T, ID>): void => {
    if (isTableSelectionPayload(selection)) {
      applySelection(selection.selectedRows, selection.selectedRowKeys);
      return;
    }
    applySelection(selection, selection.map(getRowId).filter(isSelectableId) as ID[]);
  };

  /** 清空已选行和批量按钮状态，调用方需同时清空绑定的 HynTable 主键。 */
  const clearSelection = (): void => {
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
