import { computed, ref, shallowRef, type ComputedRef, type Ref, type ShallowRef } from 'vue';
import type { HynVirtualTreeTableKey, HynVirtualTreeTableRow } from '@/components/HynVirtualTreeTable/types';

export interface VirtualTreeIndex<TRow> {
  rootRows: TRow[];
  rowByKey: Map<string, TRow>;
  childrenByParentKey: Map<string, TRow[]>;
}

export interface UseHynVirtualTreeTableOptions<TRow> {
  getRowKey: (row: TRow) => HynVirtualTreeTableKey | undefined | null;
  getParentKey: (row: TRow) => HynVirtualTreeTableKey | undefined | null;
  isRoot?: (row: TRow, parentKey: string, rowByKey: Map<string, TRow>) => boolean;
  batchSize: number;
}

export interface UseHynVirtualTreeTableReturn<TRow> {
  expandedKeys: ShallowRef<Set<string>>;
  expanding: Ref<boolean>;
  expandProgress: Ref<number>;
  expandProgressLabel: Ref<string>;
  treeIndex: ComputedRef<VirtualTreeIndex<TRow>>;
  visibleRows: ComputedRef<HynVirtualTreeTableRow<TRow>[]>;
  rootLevelExpanded: ComputedRef<boolean>;
  expandBusyText: ComputedRef<string>;
  setRows: (rows: TRow[]) => void;
  toggleRow: (treeRow: HynVirtualTreeTableRow<TRow>) => void;
  expandRootLevel: () => Promise<void>;
  collapseAll: () => void;
  toggleRootLevel: () => Promise<void>;
  cancelPendingExpand: () => void;
}

const defaultRootValues = new Set(['', '0']);

const toVirtualTreeKey = (value: HynVirtualTreeTableKey | undefined | null): string => {
  return value === undefined || value === null ? '' : String(value);
};

const waitForNextPaint = (): Promise<void> => {
  return new Promise(resolve => {
    if (typeof requestAnimationFrame !== 'function') {
      setTimeout(resolve, 0);
      return;
    }
    requestAnimationFrame(() => {
      setTimeout(resolve, 0);
    });
  });
};

const buildVirtualTreeIndex = <TRow>(
  rows: TRow[],
  options: UseHynVirtualTreeTableOptions<TRow>
): VirtualTreeIndex<TRow> => {
  const rowByKey = new Map<string, TRow>();
  const childrenByParentKey = new Map<string, TRow[]>();
  const rootRows: TRow[] = [];

  rows.forEach(row => {
    rowByKey.set(toVirtualTreeKey(options.getRowKey(row)), row);
  });

  rows.forEach(row => {
    const parentKey = toVirtualTreeKey(options.getParentKey(row));
    const isRoot = options.isRoot?.(row, parentKey, rowByKey) ?? (defaultRootValues.has(parentKey) || !rowByKey.has(parentKey));
    if (isRoot) {
      rootRows.push(row);
      return;
    }
    const children = childrenByParentKey.get(parentKey) ?? [];
    children.push(row);
    childrenByParentKey.set(parentKey, children);
  });

  return {
    rootRows,
    rowByKey,
    childrenByParentKey
  };
};

const flattenVisibleRows = <TRow>(
  treeIndex: VirtualTreeIndex<TRow>,
  expandedKeys: ReadonlySet<string>,
  options: UseHynVirtualTreeTableOptions<TRow>
): HynVirtualTreeTableRow<TRow>[] => {
  const visibleRows: HynVirtualTreeTableRow<TRow>[] = [];
  const appendRows = (rows: TRow[], depth: number): void => {
    rows.forEach(row => {
      const key = toVirtualTreeKey(options.getRowKey(row));
      const children = treeIndex.childrenByParentKey.get(key) ?? [];
      const expanded = expandedKeys.has(key);
      visibleRows.push({
        key,
        row,
        depth,
        hasChildren: children.length > 0,
        expanded
      });
      if (expanded && children.length > 0) {
        appendRows(children, depth + 1);
      }
    });
  };
  appendRows(treeIndex.rootRows, 0);
  return visibleRows;
};

const getExpandableRootKeys = <TRow>(
  treeIndex: VirtualTreeIndex<TRow>,
  options: UseHynVirtualTreeTableOptions<TRow>
): string[] => {
  return treeIndex.rootRows
    .map(row => toVirtualTreeKey(options.getRowKey(row)))
    .filter(key => (treeIndex.childrenByParentKey.get(key)?.length ?? 0) > 0);
};

const filterExpandedKeys = <TRow>(
  expandedKeys: ReadonlySet<string>,
  treeIndex: VirtualTreeIndex<TRow>
): Set<string> => {
  const nextKeys = new Set<string>();
  expandedKeys.forEach(key => {
    if (treeIndex.rowByKey.has(key) && (treeIndex.childrenByParentKey.get(key)?.length ?? 0) > 0) {
      nextKeys.add(key);
    }
  });
  return nextKeys;
};

/**
 * 高数据量树表专用状态管理：只计算可见行，配合 HynVirtualTreeTable 做视口虚拟渲染。
 */
export function useHynVirtualTreeTable<TRow>(
  sourceRows: Ref<TRow[]>,
  options: UseHynVirtualTreeTableOptions<TRow>
): UseHynVirtualTreeTableReturn<TRow> {
  const expandedKeys = shallowRef<Set<string>>(new Set<string>());
  const expanding = ref(false);
  const expandProgress = ref(0);
  const expandProgressLabel = ref('');
  let expandTaskId = 0;

  const treeIndex = computed<VirtualTreeIndex<TRow>>(() => buildVirtualTreeIndex(sourceRows.value, options));
  const visibleRows = computed<HynVirtualTreeTableRow<TRow>[]>(() =>
    flattenVisibleRows(treeIndex.value, expandedKeys.value, options)
  );
  const rootLevelExpanded = computed(() => {
    const rootKeys = getExpandableRootKeys(treeIndex.value, options);
    return rootKeys.length > 0 && rootKeys.every(key => expandedKeys.value.has(key));
  });
  const expandBusyText = computed(() => {
    if (!expanding.value) {
      return '';
    }
    return `${expandProgressLabel.value} ${Math.round(expandProgress.value * 100)}%`;
  });

  const setRows = (rows: TRow[]): void => {
    const nextIndex = buildVirtualTreeIndex(rows, options);
    sourceRows.value = rows;
    expandedKeys.value = filterExpandedKeys(expandedKeys.value, nextIndex);
  };

  const cancelPendingExpand = (): void => {
    expandTaskId++;
    expanding.value = false;
    expandProgress.value = 0;
    expandProgressLabel.value = '';
  };

  const toggleRow = (treeRow: HynVirtualTreeTableRow<TRow>): void => {
    const nextKeys = new Set<string>(expandedKeys.value);
    const key = toVirtualTreeKey(options.getRowKey(treeRow.row));
    if (treeRow.expanded) {
      nextKeys.delete(key);
    } else {
      nextKeys.add(key);
    }
    expandedKeys.value = nextKeys;
  };

  const publishExpandBatch = async (
    taskId: number,
    nextKeys: Set<string>,
    targetKeys: string[],
    endIndex: number
  ): Promise<boolean> => {
    if (taskId !== expandTaskId) {
      return false;
    }
    expandedKeys.value = new Set(nextKeys);
    expandProgress.value = targetKeys.length === 0 ? 1 : endIndex / targetKeys.length;
    await waitForNextPaint();
    return taskId === expandTaskId;
  };

  const expandRootLevel = async (): Promise<void> => {
    const rootKeys = getExpandableRootKeys(treeIndex.value, options);
    const nextKeys = new Set<string>(expandedKeys.value);
    const taskId = ++expandTaskId;
    expanding.value = true;
    expandProgress.value = 0;
    expandProgressLabel.value = '正在展开一级';
    try {
      if (rootKeys.length === 0) {
        expandProgress.value = 1;
        return;
      }
      for (let index = 0; index < rootKeys.length; index += options.batchSize) {
        const currentKeys = rootKeys.slice(index, index + options.batchSize);
        currentKeys.forEach(key => {
          nextKeys.add(key);
        });
        const endIndex = Math.min(index + options.batchSize, rootKeys.length);
        const active = await publishExpandBatch(taskId, nextKeys, rootKeys, endIndex);
        if (!active) {
          return;
        }
      }
    } finally {
      if (taskId === expandTaskId) {
        expanding.value = false;
        expandProgress.value = 0;
        expandProgressLabel.value = '';
      }
    }
  };

  const collapseAll = (): void => {
    cancelPendingExpand();
    expandedKeys.value = new Set<string>();
  };

  const toggleRootLevel = async (): Promise<void> => {
    if (expanding.value) {
      return;
    }
    if (rootLevelExpanded.value) {
      collapseAll();
      return;
    }
    await expandRootLevel();
  };

  return {
    expandedKeys,
    expanding,
    expandProgress,
    expandProgressLabel,
    treeIndex,
    visibleRows,
    rootLevelExpanded,
    expandBusyText,
    setRows,
    toggleRow,
    expandRootLevel,
    collapseAll,
    toggleRootLevel,
    cancelPendingExpand
  };
}
