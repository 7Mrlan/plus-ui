import type { Ref } from 'vue';

interface UseTreeTableExpandOptions<T> {
  tableRef: Ref<ElTableInstance | undefined>;
  data: Ref<T[]>;
  initialExpandAll?: boolean;
  getChildren?: (row: T) => T[] | undefined;
  chunkSize?: number;
  frameBudgetMs?: number;
}

const defaultChunkSize = 40;
const defaultFrameBudgetMs = 8;

const getFrameNow = (): number => {
  if (typeof performance !== 'undefined') {
    return performance.now();
  }
  return Date.now();
};

/**
 * 分帧展开或收起 Element Plus 树表，避免一次性递归造成主线程长任务。
 */
export function useTreeTableExpand<T>(options: UseTreeTableExpandOptions<T>) {
  const initialExpandAll = options.initialExpandAll ?? true;
  const chunkSize = options.chunkSize ?? defaultChunkSize;
  const frameBudgetMs = options.frameBudgetMs ?? defaultFrameBudgetMs;
  const getChildren =
    options.getChildren ??
    ((row: T): T[] | undefined => {
      const children = (row as { children?: T[] }).children;
      return Array.isArray(children) ? children : undefined;
    });

  const isExpandAll = ref(initialExpandAll);
  const expanding = ref(false);
  let activeRunId = 0;
  let cancelScheduledFrame: (() => void) | undefined;
  let resolveCurrentExpand: (() => void) | undefined;

  const clearScheduledFrame = (): void => {
    if (cancelScheduledFrame) {
      cancelScheduledFrame();
      cancelScheduledFrame = undefined;
    }
  };

  const scheduleNextFrame = (callback: () => void): void => {
    clearScheduledFrame();
    if (typeof requestAnimationFrame === 'function') {
      const frameId = requestAnimationFrame(callback);
      cancelScheduledFrame = () => cancelAnimationFrame(frameId);
      return;
    }
    const timerId = setTimeout(callback, 16);
    cancelScheduledFrame = () => clearTimeout(timerId);
  };

  const collectRows = (rows: T[]): T[] => {
    const collectedRows: T[] = [];
    const stack: T[] = [];
    for (let index = rows.length - 1; index >= 0; index--) {
      stack.push(rows[index]);
    }
    while (stack.length > 0) {
      const row = stack.pop();
      if (!row) {
        continue;
      }
      collectedRows.push(row);
      const children = getChildren(row);
      if (!children?.length) {
        continue;
      }
      for (let index = children.length - 1; index >= 0; index--) {
        stack.push(children[index]);
      }
    }
    return collectedRows;
  };

  const finishExpand = (runId: number): void => {
    if (runId !== activeRunId) {
      return;
    }
    clearScheduledFrame();
    expanding.value = false;
    const resolve = resolveCurrentExpand;
    resolveCurrentExpand = undefined;
    resolve?.();
  };

  const cancelExpand = (): void => {
    activeRunId++;
    clearScheduledFrame();
    expanding.value = false;
    const resolve = resolveCurrentExpand;
    resolveCurrentExpand = undefined;
    resolve?.();
  };

  const setExpandAll = async (expanded: boolean): Promise<void> => {
    cancelExpand();
    const runId = activeRunId;
    isExpandAll.value = expanded;
    const rows = collectRows(options.data.value);
    if (rows.length === 0) {
      return;
    }

    expanding.value = true;
    let rowIndex = 0;
    await new Promise<void>(resolve => {
      resolveCurrentExpand = resolve;
      const processFrame = (): void => {
        if (runId !== activeRunId) {
          return;
        }
        const frameStart = getFrameNow();
        let processedRows = 0;
        while (rowIndex < rows.length && processedRows < chunkSize && getFrameNow() - frameStart < frameBudgetMs) {
          options.tableRef.value?.toggleRowExpansion(rows[rowIndex], expanded);
          rowIndex++;
          processedRows++;
        }
        if (rowIndex >= rows.length) {
          finishExpand(runId);
          return;
        }
        scheduleNextFrame(processFrame);
      };
      scheduleNextFrame(processFrame);
    });
  };

  const handleToggleExpandAll = async (): Promise<void> => {
    await setExpandAll(!isExpandAll.value);
  };

  onBeforeUnmount(() => {
    cancelExpand();
  });

  return {
    isExpandAll,
    expanding,
    cancelExpand,
    setExpandAll,
    handleToggleExpandAll
  };
}
