<template>
  <div
    class="hyn-table data-table"
    :class="{ 'is-horizontal-overflow': hasHorizontalOverflow }"
    role="grid"
    :aria-busy="loading"
  >
    <div ref="scrollElement" class="hyn-table__scroll" @scroll="handleScroll">
      <div class="hyn-table__header" role="row" :style="headerStyle">
        <div
          v-if="selection"
          class="hyn-table__header-cell hyn-table__selection-cell is-center"
          :style="selectionColumnStyle"
          role="columnheader"
        >
          <input
            v-if="multiple"
            class="hyn-table__checkbox"
            type="checkbox"
            :checked="allVisibleRowsSelected"
            :indeterminate="someVisibleRowsSelected"
            :disabled="rows.length === 0"
            aria-label="选择全部"
            @change="handleSelectAllChange"
          />
        </div>
        <div
          v-for="column in columns"
          :key="column.key"
          class="hyn-table__header-cell"
          :class="getCellClasses(column)"
          :style="getColumnStyle(column)"
          role="columnheader"
        >
          {{ column.title }}
        </div>
      </div>

      <div
        v-if="loading && rows.length === 0"
        class="hyn-table__skeleton"
        :style="{ minWidth: tableMinWidth }"
      >
        <div v-for="rowIndex in skeletonRows" :key="rowIndex" class="hyn-table__row is-skeleton">
          <div v-if="selection" class="hyn-table__cell hyn-table__selection-cell" :style="selectionColumnStyle">
            <span class="hyn-table__skeleton-dot" />
          </div>
          <div
            v-for="column in columns"
            :key="column.key"
            class="hyn-table__cell"
            :class="getCellClasses(column)"
            :style="getColumnStyle(column)"
          >
            <span class="hyn-table__skeleton-bar" :style="{ width: getSkeletonWidth(column, rowIndex) }" />
          </div>
        </div>
      </div>

      <div v-else-if="rows.length === 0" class="hyn-table__empty" :style="{ minWidth: tableMinWidth }">
        {{ emptyText }}
      </div>

      <div
        v-else
        class="hyn-table__body-spacer"
        :style="{ height: totalSize, minWidth: tableMinWidth }"
        role="rowgroup"
      >
        <div
          v-for="virtualRow in virtualRows"
          :key="getVirtualRowKey(virtualRow.index, virtualRow.key)"
          class="hyn-table__row"
          :class="{ 'is-selected': isRowSelected(rows[virtualRow.index]), 'is-current': isCurrentRow(rows[virtualRow.index]) }"
          :style="getVirtualRowStyle(virtualRow.start, virtualRow.size)"
          role="row"
          @click="handleRowClick(rows[virtualRow.index])"
        >
          <template v-if="rows[virtualRow.index]">
            <div
              v-if="selection"
              class="hyn-table__cell hyn-table__selection-cell is-center"
              :style="selectionColumnStyle"
              role="gridcell"
              @click.stop
            >
              <input
                class="hyn-table__checkbox"
                type="checkbox"
                :checked="isRowSelected(rows[virtualRow.index])"
                :aria-label="`选择第 ${virtualRow.index + 1} 行`"
                @change="event => handleRowSelectionChange(rows[virtualRow.index], event)"
              />
            </div>
            <div
              v-for="column in columns"
              :key="column.key"
              class="hyn-table__cell"
              :class="getCellClasses(column)"
              :style="getColumnStyle(column)"
              role="gridcell"
            >
              <HynTableActionCell
                v-if="column.actions !== undefined"
                :row="rows[virtualRow.index]"
                :actions="column.actions"
              />
              <div v-else class="hyn-table__cell-text" :title="formatCellValue(resolveColumnValue(rows[virtualRow.index], column))">
                <slot
                  :name="getSlotName(column)"
                  :row="rows[virtualRow.index]"
                  :row-index="virtualRow.index"
                  :value="resolveColumnValue(rows[virtualRow.index], column)"
                >
                  {{ formatCellValue(resolveColumnValue(rows[virtualRow.index], column)) }}
                </slot>
              </div>
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts" generic="TRow">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, type CSSProperties } from 'vue';
import { useVirtualizer } from '@tanstack/vue-virtual';
import HynTableActionCell from './HynTableActionCell.vue';
import type {
  HynTableColumn,
  HynTableColumnStyle,
  HynTableKey,
  HynTableSelectAllChange,
  HynTableSelectionChange,
  HynTableSlotScope
} from './types';

const props = withDefaults(
  defineProps<{
    rows: TRow[];
    columns: HynTableColumn<TRow>[];
    rowKey: (row: TRow) => HynTableKey;
    selectedRowKeys?: HynTableKey[];
    currentRowKey?: HynTableKey | null;
    loading?: boolean;
    emptyText?: string;
    rowHeight?: number;
    headerHeight?: number;
    overscan?: number;
    selection?: boolean;
    multiple?: boolean;
    selectionWidth?: number;
  }>(),
  {
    selectedRowKeys: () => [],
    currentRowKey: null,
    loading: false,
    emptyText: '暂无数据',
    rowHeight: 48,
    headerHeight: 48,
    overscan: 12,
    selection: false,
    multiple: true,
    selectionWidth: 50
  }
);

const emit = defineEmits<{
  'update:selectedRowKeys': [selectedRowKeys: HynTableKey[]];
  'selection-change': [payload: HynTableSelectionChange<TRow>];
  'select-all-change': [payload: HynTableSelectAllChange<TRow>];
  'row-click': [row: TRow];
}>();

defineSlots<Record<string, (props: HynTableSlotScope<TRow>) => unknown>>();

const defaultColumnWidth = 160;
const actionButtonSize = 28;
const actionButtonGap = 8;
const actionColumnPadding = 32;
const actionColumnMinWidth = 96;
const skeletonRows = [0, 1, 2, 3, 4, 5, 6, 7];
const scrollElement = ref<HTMLDivElement | null>(null);
const hasHorizontalOverflow = ref(false);
let scrollResizeObserver: ResizeObserver | null = null;
const selectedKeySet = computed(() => new Set(props.selectedRowKeys.map(key => String(key))));
const rowVirtualizer = useVirtualizer<HTMLDivElement, HTMLDivElement>(
  computed(() => ({
    count: props.rows.length,
    getScrollElement: () => scrollElement.value,
    estimateSize: () => props.rowHeight,
    overscan: props.overscan
  }))
);

const virtualRows = computed(() => rowVirtualizer.value.getVirtualItems());
const totalSize = computed(() => `${rowVirtualizer.value.getTotalSize()}px`);
const selectionColumnStyle = computed<CSSProperties>(() => ({
  width: `${props.selectionWidth}px`,
  minWidth: `${props.selectionWidth}px`,
  flex: `0 0 ${props.selectionWidth}px`
}));
const tableMinWidth = computed(() => {
  const columnWidth = props.columns.reduce((total, column) => total + getColumnBaseWidth(column), 0);
  return `${columnWidth + (props.selection ? props.selectionWidth : 0)}px`;
});
const headerStyle = computed<CSSProperties>(() => ({
  minWidth: tableMinWidth.value,
  height: `${props.headerHeight}px`
}));
const visibleRowKeys = computed(() => props.rows.map(row => String(props.rowKey(row))));
const allVisibleRowsSelected = computed(
  () => visibleRowKeys.value.length > 0 && visibleRowKeys.value.every(key => selectedKeySet.value.has(key))
);
const someVisibleRowsSelected = computed(
  () => visibleRowKeys.value.some(key => selectedKeySet.value.has(key)) && !allVisibleRowsSelected.value
);

watch(
  () => [props.rows.length, props.rowHeight, tableMinWidth.value],
  () => {
    rowVirtualizer.value.measure();
    scheduleScrollStateUpdate();
  },
  { flush: 'post' }
);

/** 根据操作按钮数量计算操作列宽度，保持按钮完整展示且不过度占宽。 */
function getActionColumnWidth(actionCount: number): number {
  const normalizedCount = Math.max(1, actionCount);
  return Math.max(
    actionColumnMinWidth,
    normalizedCount * actionButtonSize + (normalizedCount - 1) * actionButtonGap + actionColumnPadding
  );
}

/** 读取操作列按钮数量，优先使用 actions 配置，兼容旧 actionCount 宽度配置。 */
function getActionCount(column: HynTableColumn<TRow>): number | undefined {
  if (column.actions !== undefined) {
    return column.actions.length;
  }
  return column.actionCount;
}

/** 同步滚动容器溢出状态，只有横向溢出时才启用右侧固定列表现。 */
const updateScrollState = (): void => {
  const element = scrollElement.value;
  if (!element) {
    hasHorizontalOverflow.value = false;
    return;
  }
  hasHorizontalOverflow.value = element.scrollWidth - element.clientWidth > 1;
};

/** 等 DOM 尺寸稳定后再测量滚动状态，避免数据刷新时读到旧宽度。 */
const scheduleScrollStateUpdate = (): void => {
  void nextTick(() => {
    updateScrollState();
  });
};

const handleScroll = (): void => {
  updateScrollState();
};

function getColumnBaseWidth(column: HynTableColumn<TRow>): number {
  const actionCount = getActionCount(column);
  if (actionCount !== undefined) {
    return Math.max(getActionColumnWidth(actionCount), column.minWidth ?? 0);
  }
  return column.width ?? column.minWidth ?? defaultColumnWidth;
}

const getColumnStyle = (column: HynTableColumn<TRow>): HynTableColumnStyle => {
  const baseWidth = getColumnBaseWidth(column);
  const actionCount = getActionCount(column);
  const style: HynTableColumnStyle = {
    minWidth: `${baseWidth}px`,
    textAlign: column.align ?? 'left'
  };
  if (column.width !== undefined || actionCount !== undefined || column.sticky === 'right') {
    style.width = `${baseWidth}px`;
    style.flex = `0 0 ${baseWidth}px`;
    return style;
  }
  style.flex = `1 1 ${baseWidth}px`;
  return style;
};

const getCellClasses = (column: HynTableColumn<TRow>): Array<string | Record<string, boolean>> => {
  return [
    `is-${column.align ?? 'left'}`,
    {
      'is-sticky-right': column.sticky === 'right',
      'is-action': getActionCount(column) !== undefined
    }
  ];
};

const getSlotName = (column: HynTableColumn<TRow>): string => {
  return column.slot ?? column.key;
};

const resolveColumnValue = (row: TRow, column: HynTableColumn<TRow>): unknown => {
  if (!column.field || row === null || typeof row !== 'object') {
    return '';
  }
  return (row as Record<string, unknown>)[column.field];
};

const formatCellValue = (value: unknown): string => {
  if (value === undefined || value === null) {
    return '';
  }
  return String(value);
};

const getVirtualRowKey = (index: number, fallbackKey: unknown): HynTableKey => {
  const row = props.rows[index];
  if (row !== undefined) {
    return props.rowKey(row);
  }
  return typeof fallbackKey === 'number' || typeof fallbackKey === 'string' ? fallbackKey : String(fallbackKey);
};

const getVirtualRowStyle = (start: number, size: number): CSSProperties => {
  return {
    height: `${size}px`,
    transform: `translateY(${start}px)`
  };
};

const getSkeletonWidth = (column: HynTableColumn<TRow>, rowIndex: number): string => {
  if (column.width !== undefined && column.width <= 120) {
    return '48%';
  }
  return rowIndex % 3 === 0 ? '58%' : '72%';
};

const isRowSelected = (row: TRow | undefined): boolean => {
  if (!row) {
    return false;
  }
  return selectedKeySet.value.has(String(props.rowKey(row)));
};

/** 判断当前业务上下文行，用于列表页点击行后的高亮展示。 */
const isCurrentRow = (row: TRow | undefined): boolean => {
  if (!row || props.currentRowKey === null || props.currentRowKey === undefined) {
    return false;
  }
  return String(props.rowKey(row)) === String(props.currentRowKey);
};

const emitSelectedKeys = (keys: HynTableKey[]): void => {
  emit('update:selectedRowKeys', keys);
};

const handleRowSelectionChange = (row: TRow, event: Event): void => {
  const checked = (event.target as HTMLInputElement).checked;
  const rowKey = props.rowKey(row);
  const nextKeys = props.multiple ? [...props.selectedRowKeys] : [];
  const existingIndex = nextKeys.findIndex(key => String(key) === String(rowKey));
  if (checked && existingIndex === -1) {
    nextKeys.push(rowKey);
  }
  if (!checked && existingIndex !== -1) {
    nextKeys.splice(existingIndex, 1);
  }
  emitSelectedKeys(nextKeys);
  emit('selection-change', {
    row,
    selected: checked,
    selectedRowKeys: nextKeys
  });
};

const handleSelectAllChange = (event: Event): void => {
  const checked = (event.target as HTMLInputElement).checked;
  const currentKeys = [...props.selectedRowKeys];
  const nextKeys = checked
    ? [
        ...currentKeys,
        ...props.rows.map(row => props.rowKey(row)).filter(key => !currentKeys.some(currentKey => String(currentKey) === String(key)))
      ]
    : currentKeys.filter(key => !visibleRowKeys.value.includes(String(key)));
  emitSelectedKeys(nextKeys);
  emit('select-all-change', {
    selected: checked,
    rows: props.rows,
    selectedRowKeys: nextKeys
  });
};

const handleRowClick = (row: TRow | undefined): void => {
  if (!row) {
    return;
  }
  emit('row-click', row);
};

const measure = (): void => {
  rowVirtualizer.value.measure();
};

const scrollToIndex = (index: number): void => {
  rowVirtualizer.value.scrollToIndex(index, { align: 'start' });
};

onMounted(() => {
  scheduleScrollStateUpdate();
  if (typeof ResizeObserver === 'undefined' || !scrollElement.value) {
    return;
  }
  scrollResizeObserver = new ResizeObserver(() => {
    updateScrollState();
  });
  scrollResizeObserver.observe(scrollElement.value);
});

onBeforeUnmount(() => {
  scrollResizeObserver?.disconnect();
  scrollResizeObserver = null;
});

defineExpose({
  measure,
  scrollToIndex
});
</script>

<style lang="scss" scoped>
.hyn-table {
  --hyn-table-current-row-bg: var(--el-table-current-row-bg-color, var(--el-fill-color-light));
  --hyn-table-row-hover-bg: var(--el-table-row-hover-bg-color, var(--el-fill-color-light));
  --hyn-table-scrollbar-size: 10px;
  --hyn-table-scrollbar-thumb: transparent;
  --hyn-table-scrollbar-thumb-hover: var(--el-scrollbar-bg-color, rgb(144 147 153 / 0.34));

  position: relative;
  display: flex;
  width: 100%;
  min-width: 0;
  height: 100%;
  min-height: 220px;
  flex-direction: column;
  border: 1px solid var(--app-surface-border);
  border-radius: var(--app-radius-base);
  background: var(--el-bg-color);
  color: var(--app-text-title);
  overflow: hidden;
}

.hyn-table__scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  scrollbar-gutter: stable;
  scrollbar-width: thin;
  scrollbar-color: var(--hyn-table-scrollbar-thumb) transparent;
}

.hyn-table:hover .hyn-table__scroll {
  scrollbar-color: var(--hyn-table-scrollbar-thumb-hover) transparent;
}

.hyn-table__scroll::-webkit-scrollbar {
  width: var(--hyn-table-scrollbar-size);
  height: var(--hyn-table-scrollbar-size);
}

.hyn-table__scroll::-webkit-scrollbar-thumb {
  min-height: 42px;
  border: 3px solid transparent;
  border-radius: 999px;
  background-color: var(--hyn-table-scrollbar-thumb);
  background-clip: content-box;
}

.hyn-table:hover .hyn-table__scroll::-webkit-scrollbar-thumb {
  background-color: var(--hyn-table-scrollbar-thumb-hover);
}

.hyn-table__scroll::-webkit-scrollbar-track {
  background: transparent;
}

.hyn-table__header {
  position: sticky;
  top: 0;
  z-index: 6;
  display: flex;
  background: var(--tableHeaderBg);
  color: var(--tableHeaderTextColor);
  font-size: var(--app-font-size-base);
  font-weight: 500;
  border-bottom: 1px solid var(--app-surface-border);
}

.hyn-table__header-cell,
.hyn-table__cell {
  display: flex;
  align-items: center;
  min-width: 0;
  height: var(--app-table-row-height);
  padding: 7px 12px;
  font-size: var(--app-font-size-base);
  line-height: var(--app-line-height-base);
  box-sizing: border-box;
}

.hyn-table__header-cell.is-center,
.hyn-table__cell.is-center,
.hyn-table__selection-cell {
  justify-content: center;
}

.hyn-table__header-cell.is-right,
.hyn-table__cell.is-right {
  justify-content: flex-end;
}

.hyn-table__header-cell.is-sticky-right,
.hyn-table__cell.is-sticky-right {
  position: sticky;
  right: 0;
  z-index: 4;
  background: inherit;
}

.hyn-table:not(.is-horizontal-overflow) .hyn-table__header-cell.is-sticky-right,
.hyn-table:not(.is-horizontal-overflow) .hyn-table__cell.is-sticky-right {
  position: static;
  z-index: auto;
}

.hyn-table__header-cell.is-sticky-right {
  z-index: 8;
  background: var(--tableHeaderBg);
}

.hyn-table__header-cell.is-action,
.hyn-table__cell.is-action {
  padding-inline: 8px;
}

.hyn-table__row {
  position: absolute;
  top: 0;
  left: 0;
  display: flex;
  width: 100%;
  min-width: 100%;
  border-bottom: 1px solid var(--app-surface-border);
  background: var(--el-bg-color);
  transition: background-color 0.12s ease;
  will-change: transform;
}

.hyn-table__row.is-selected,
.hyn-table__row.is-current {
  background: var(--hyn-table-current-row-bg);
}

.hyn-table__row.is-selected .hyn-table__cell.is-sticky-right,
.hyn-table__row.is-current .hyn-table__cell.is-sticky-right {
  background: var(--hyn-table-current-row-bg);
}

.hyn-table__row:hover {
  background: var(--hyn-table-row-hover-bg);
}

.hyn-table__row:hover .hyn-table__cell.is-sticky-right {
  background: var(--hyn-table-row-hover-bg);
}

.hyn-table__body-spacer {
  position: relative;
  width: 100%;
}

.hyn-table__cell-text {
  display: block;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.hyn-table__cell.is-sticky-right .hyn-table__cell-text,
.hyn-table__cell.is-action .hyn-table__cell-text {
  display: flex;
  width: 100%;
  justify-content: center;
  overflow: visible;
}

.hyn-table__checkbox {
  width: 16px;
  height: 16px;
  margin: 0;
  cursor: pointer;
  accent-color: var(--el-color-primary);
}

.hyn-table__empty {
  display: flex;
  height: 100%;
  min-height: 180px;
  align-items: center;
  justify-content: center;
  color: var(--el-text-color-secondary);
  font-size: var(--app-font-size-base);
}

.hyn-table__skeleton {
  display: flex;
  flex-direction: column;
}

.hyn-table__row.is-skeleton {
  position: static;
  transform: none;
}

.hyn-table__skeleton-dot,
.hyn-table__skeleton-bar {
  display: block;
  border-radius: 999px;
  background: linear-gradient(
    90deg,
    var(--app-surface-muted) 0%,
    var(--el-fill-color-light) 46%,
    var(--app-surface-muted) 100%
  );
  background-size: 220% 100%;
  animation: hyn-table-skeleton 1.1s ease-in-out infinite;
}

.hyn-table__skeleton-dot {
  width: 16px;
  height: 16px;
}

.hyn-table__skeleton-bar {
  height: 14px;
}

@keyframes hyn-table-skeleton {
  0% {
    background-position: 100% 0;
  }

  100% {
    background-position: -100% 0;
  }
}
</style>
