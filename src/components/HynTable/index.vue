<template>
  <div class="hyn-table data-table" role="grid" :aria-busy="loading">
    <div ref="scrollElement" class="hyn-table__scroll">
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
              <div class="hyn-table__cell-text" :title="formatCellValue(resolveColumnValue(rows[virtualRow.index], column))">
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
import { computed, ref, watch, type CSSProperties } from 'vue';
import { useVirtualizer } from '@tanstack/vue-virtual';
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
const skeletonRows = [0, 1, 2, 3, 4, 5, 6, 7];
const scrollElement = ref<HTMLDivElement | null>(null);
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
  () => [props.rows.length, props.rowHeight],
  () => {
    rowVirtualizer.value.measure();
  },
  { flush: 'post' }
);

const getColumnBaseWidth = (column: HynTableColumn<TRow>): number => {
  return column.width ?? column.minWidth ?? defaultColumnWidth;
};

const getColumnStyle = (column: HynTableColumn<TRow>): HynTableColumnStyle => {
  const baseWidth = getColumnBaseWidth(column);
  const style: HynTableColumnStyle = {
    minWidth: `${baseWidth}px`,
    textAlign: column.align ?? 'left'
  };
  if (column.width !== undefined) {
    style.width = `${column.width}px`;
    style.flex = `0 0 ${column.width}px`;
    return style;
  }
  style.flex = `1 1 ${baseWidth}px`;
  return style;
};

const getCellClasses = (column: HynTableColumn<TRow>): Array<string | Record<string, boolean>> => {
  return [
    `is-${column.align ?? 'left'}`,
    {
      'is-sticky-right': column.sticky === 'right'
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

defineExpose({
  measure,
  scrollToIndex
});
</script>

<style lang="scss" scoped>
.hyn-table {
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
  scrollbar-width: thin;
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
  box-shadow: -8px 0 14px -14px rgb(15 23 42 / 0.42);
}

.hyn-table__header-cell.is-sticky-right {
  z-index: 8;
  background: var(--tableHeaderBg);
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

.hyn-table__row:hover,
.hyn-table__row.is-selected,
.hyn-table__row.is-current {
  background: var(--app-surface-muted);
}

.hyn-table__row:hover .hyn-table__cell.is-sticky-right,
.hyn-table__row.is-selected .hyn-table__cell.is-sticky-right,
.hyn-table__row.is-current .hyn-table__cell.is-sticky-right {
  background: var(--app-surface-muted);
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
