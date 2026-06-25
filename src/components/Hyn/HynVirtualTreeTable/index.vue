<template>
  <div
    class="hyn-virtual-tree-table data-table"
    :class="{ 'is-horizontal-overflow': hasHorizontalOverflow }"
    :style="tableStyle"
    role="treegrid"
    :aria-busy="loading || busy"
  >
    <div v-if="busy" class="hyn-virtual-tree-table__progress">
      <div class="hyn-virtual-tree-table__progress-track">
        <div class="hyn-virtual-tree-table__progress-bar" :style="progressStyle"></div>
      </div>
      <span v-if="busyText" class="hyn-virtual-tree-table__progress-text">{{ busyText }}</span>
    </div>

    <div ref="scrollElement" class="hyn-virtual-tree-table__scroll" @scroll="handleScroll">
      <div class="hyn-virtual-tree-table__header" role="row" :style="headerStyle">
        <div
          v-for="column in columns"
          :key="column.key"
          class="hyn-virtual-tree-table__header-cell"
          :class="getCellClasses(column)"
          :style="getColumnStyle(column)"
          role="columnheader"
        >
          {{ column.title }}
        </div>
      </div>

      <div
        v-if="loading && rows.length === 0"
        class="hyn-virtual-tree-table__skeleton"
        :style="{ minWidth: tableMinWidth }"
      >
        <div v-for="rowIndex in skeletonRows" :key="rowIndex" class="hyn-virtual-tree-table__row is-skeleton">
          <div
            v-for="column in columns"
            :key="column.key"
            class="hyn-virtual-tree-table__cell"
            :class="getCellClasses(column)"
            :style="getColumnStyle(column)"
          >
            <span class="hyn-virtual-tree-table__skeleton-bar" :style="{ width: getSkeletonWidth(column, rowIndex) }" />
          </div>
        </div>
      </div>

      <div
        v-else-if="rows.length === 0"
        class="hyn-virtual-tree-table__empty"
        :style="{ minWidth: tableMinWidth }"
      >
        {{ emptyText }}
      </div>

      <div
        v-else
        class="hyn-virtual-tree-table__body-spacer"
        :style="{ height: totalSize, minWidth: tableMinWidth }"
        role="rowgroup"
      >
        <div
          v-for="virtualRow in virtualRows"
          :key="getVirtualRowKey(virtualRow.index, virtualRow.key)"
          class="hyn-virtual-tree-table__row"
          :style="getVirtualRowStyle(virtualRow.start, virtualRow.size)"
          role="row"
        >
          <template v-if="rows[virtualRow.index]">
            <div
              v-for="column in columns"
              :key="column.key"
              class="hyn-virtual-tree-table__cell"
              :class="getCellClasses(column)"
              :style="getColumnStyle(column)"
              role="gridcell"
            >
              <HynTableActionCell
                v-if="column.actions !== undefined"
                :row="rows[virtualRow.index].row"
                :actions="column.actions"
              />
              <div
                v-else-if="column.tree"
                class="hyn-virtual-tree-table__tree-cell"
                :style="getTreeCellStyle(rows[virtualRow.index])"
              >
                <button
                  v-if="rows[virtualRow.index].hasChildren"
                  class="hyn-virtual-tree-table__toggle"
                  :class="{ 'is-expanded': rows[virtualRow.index].expanded, 'is-loading': rows[virtualRow.index].loading }"
                  type="button"
                  :title="getToggleTitle(rows[virtualRow.index])"
                  :aria-expanded="rows[virtualRow.index].expanded"
                  :aria-busy="rows[virtualRow.index].loading"
                  :disabled="rows[virtualRow.index].loading"
                  @click.stop="emitToggleRow(rows[virtualRow.index])"
                >
                  <span class="hyn-virtual-tree-table__caret" aria-hidden="true"></span>
                </button>
                <span v-else class="hyn-virtual-tree-table__toggle-spacer" aria-hidden="true"></span>
                <div class="hyn-virtual-tree-table__cell-text" :title="formatCellValue(resolveColumnValue(rows[virtualRow.index].row, column))">
                  <slot
                    :name="getSlotName(column)"
                    :row="rows[virtualRow.index].row"
                    :tree-row="rows[virtualRow.index]"
                    :value="resolveColumnValue(rows[virtualRow.index].row, column)"
                  >
                    {{ formatCellValue(resolveColumnValue(rows[virtualRow.index].row, column)) }}
                  </slot>
                </div>
                <span
                  v-if="rows[virtualRow.index].loadError"
                  class="hyn-virtual-tree-table__load-error"
                  :title="rows[virtualRow.index].loadError"
                >
                  加载失败
                </span>
              </div>
              <div
                v-else
                class="hyn-virtual-tree-table__cell-text"
                :title="formatCellValue(resolveColumnValue(rows[virtualRow.index].row, column))"
              >
                <slot
                  :name="getSlotName(column)"
                  :row="rows[virtualRow.index].row"
                  :tree-row="rows[virtualRow.index]"
                  :value="resolveColumnValue(rows[virtualRow.index].row, column)"
                >
                  {{ formatCellValue(resolveColumnValue(rows[virtualRow.index].row, column)) }}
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
import { useVirtualizer, type VirtualItem } from '@tanstack/vue-virtual';
import HynTableActionCell from '../HynTable/internal/HynTableActionCell.vue';
import type {
  HynVirtualTreeTableColumn,
  HynVirtualTreeTableColumnStyle,
  HynVirtualTreeTableHeight,
  HynVirtualTreeTableKey,
  HynVirtualTreeTableRow,
  HynVirtualTreeTableSlotScope
} from './types';

const defaultVisibleRowCount = 10;

const props = withDefaults(
  defineProps<{
    rows: HynVirtualTreeTableRow<TRow>[];
    columns: HynVirtualTreeTableColumn<TRow>[];
    loading?: boolean;
    busy?: boolean;
    busyText?: string;
    progress?: number;
    emptyText?: string;
    height?: HynVirtualTreeTableHeight;
    visibleRowCount?: number;
    rowHeight?: number;
    headerHeight?: number;
    overscan?: number;
    treeIndent?: number;
  }>(),
  {
    loading: false,
    busy: false,
    busyText: '',
    progress: 0,
    emptyText: '暂无数据',
    height: undefined,
    visibleRowCount: defaultVisibleRowCount,
    rowHeight: 48,
    headerHeight: 48,
    overscan: 12,
    treeIndent: 22
  }
);

const emit = defineEmits<{
  'toggle-row': [treeRow: HynVirtualTreeTableRow<TRow>];
}>();

defineSlots<Record<string, (props: HynVirtualTreeTableSlotScope<TRow>) => unknown>>();

const defaultColumnWidth = 160;
const actionButtonSize = 28;
const actionButtonGap = 8;
const actionColumnPadding = 32;
const actionColumnMinWidth = 96;
const minimumVisibleRowCount = 1;
const skeletonRows = [0, 1, 2, 3, 4, 5, 6, 7];
const scrollElement = ref<HTMLDivElement | null>(null);
const hasHorizontalOverflow = ref(false);
let scrollResizeObserver: ResizeObserver | null = null;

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
const defaultTableHeight = computed(() => `${props.headerHeight + normalizeVisibleRowCount(props.visibleRowCount) * props.rowHeight}px`);
const tableMinWidth = computed(() => `${props.columns.reduce((total, column) => total + getColumnBaseWidth(column), 0)}px`);
const headerStyle = computed<CSSProperties>(() => ({
  minWidth: tableMinWidth.value,
  width: '100%',
  height: `${props.headerHeight}px`
}));
const tableStyle = computed<CSSProperties>(() => {
  const style = {
    '--hyn-virtual-tree-table-header-height': `${props.headerHeight}px`,
    '--hyn-virtual-tree-table-default-height': defaultTableHeight.value
  } as CSSProperties;

  if (props.height !== undefined) {
    style.height = normalizeCssSize(props.height);
  }

  return style;
});
const progressStyle = computed<CSSProperties>(() => ({
  transform: `scaleX(${Math.min(Math.max(props.progress, 0), 1)})`
}));

watch(
  () => [props.rows.length, props.rowHeight, props.headerHeight, props.visibleRowCount, props.height, tableMinWidth.value],
  () => {
    rowVirtualizer.value.measure();
    scheduleScrollStateUpdate();
  },
  { flush: 'post' }
);

/** 将数字尺寸转换为 px 字符串，字符串尺寸保持调用方传入的 CSS 表达式。 */
const normalizeCssSize = (value: HynVirtualTreeTableHeight): string => {
  return typeof value === 'number' ? `${value}px` : value;
};

/** 归一化默认可见行数，避免 0 或负数让虚拟树表失去可视窗口。 */
const normalizeVisibleRowCount = (visibleRowCount: number): number => {
  if (!Number.isFinite(visibleRowCount)) {
    return defaultVisibleRowCount;
  }
  return Math.max(minimumVisibleRowCount, Math.floor(visibleRowCount));
};

/** 根据操作按钮数量计算操作列宽度，保持按钮完整展示且不过度占宽。 */
function getActionColumnWidth(actionCount: number): number {
  const normalizedCount = Math.max(1, actionCount);
  return Math.max(
    actionColumnMinWidth,
    normalizedCount * actionButtonSize + (normalizedCount - 1) * actionButtonGap + actionColumnPadding
  );
}

/** 读取操作列按钮数量，优先使用 actions 配置，兼容旧 actionCount 宽度配置。 */
function getActionCount(column: HynVirtualTreeTableColumn<TRow>): number | undefined {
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

/** 等 DOM 尺寸稳定后再测量滚动状态，避免展开树节点时读到旧宽度。 */
const scheduleScrollStateUpdate = (): void => {
  void nextTick(() => {
    updateScrollState();
  });
};

const handleScroll = (): void => {
  updateScrollState();
};

function getColumnBaseWidth(column: HynVirtualTreeTableColumn<TRow>): number {
  const actionCount = getActionCount(column);
  if (actionCount !== undefined) {
    return Math.max(getActionColumnWidth(actionCount), column.minWidth ?? 0);
  }
  return column.width ?? column.minWidth ?? defaultColumnWidth;
}

const getColumnStyle = (column: HynVirtualTreeTableColumn<TRow>): HynVirtualTreeTableColumnStyle => {
  const baseWidth = getColumnBaseWidth(column);
  const actionCount = getActionCount(column);
  const style: HynVirtualTreeTableColumnStyle = {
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

const getCellClasses = (column: HynVirtualTreeTableColumn<TRow>): Array<string | Record<string, boolean>> => {
  return [
    `is-${column.align ?? 'left'}`,
    {
      'is-tree-column': column.tree === true,
      'is-sticky-right': column.sticky === 'right',
      'is-action': getActionCount(column) !== undefined
    }
  ];
};

const getSlotName = (column: HynVirtualTreeTableColumn<TRow>): string => {
  return column.slot ?? column.key;
};

const resolveColumnValue = (row: TRow, column: HynVirtualTreeTableColumn<TRow>): unknown => {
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

const getTreeCellStyle = (treeRow: HynVirtualTreeTableRow<TRow>): CSSProperties => {
  return {
    paddingInlineStart: `${treeRow.depth * props.treeIndent}px`
  };
};

/** 加载中的节点不重复触发展开，避免业务层重复请求。 */
const emitToggleRow = (treeRow: HynVirtualTreeTableRow<TRow>): void => {
  if (treeRow.loading) {
    return;
  }
  emit('toggle-row', treeRow);
};

/** 根据节点状态生成展开按钮标题，错误信息通过 title 暴露完整上下文。 */
const getToggleTitle = (treeRow: HynVirtualTreeTableRow<TRow>): string => {
  if (treeRow.loading) {
    return '正在加载子节点';
  }
  if (treeRow.loadError) {
    return treeRow.loadError;
  }
  return treeRow.expanded ? '收起' : '展开';
};

const getVirtualRowKey = (index: number, fallbackKey: unknown): HynVirtualTreeTableKey => {
  const rowKey = props.rows[index]?.key;
  if (rowKey !== undefined) {
    return rowKey;
  }
  return typeof fallbackKey === 'number' || typeof fallbackKey === 'string' ? fallbackKey : String(fallbackKey);
};

const getVirtualRowStyle = (start: number, size: number): CSSProperties => {
  return {
    height: `${size}px`,
    transform: `translateY(${start}px)`
  };
};

const getSkeletonWidth = (column: HynVirtualTreeTableColumn<TRow>, rowIndex: number): string => {
  if (column.tree) {
    return rowIndex % 2 === 0 ? '68%' : '52%';
  }
  if (column.width !== undefined && column.width <= 120) {
    return '48%';
  }
  return rowIndex % 3 === 0 ? '58%' : '72%';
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
.hyn-virtual-tree-table {
  --hyn-virtual-tree-table-row-hover-bg: var(--el-table-row-hover-bg-color, var(--el-fill-color-light));
  --hyn-virtual-tree-table-scrollbar-size: 10px;
  --hyn-virtual-tree-table-scrollbar-thumb: transparent;
  --hyn-virtual-tree-table-scrollbar-thumb-hover: var(--el-scrollbar-bg-color, rgb(144 147 153 / 0.34));

  position: relative;
  display: flex;
  width: 100%;
  min-width: 0;
  height: var(--hyn-virtual-tree-table-default-height);
  min-height: min(220px, var(--hyn-virtual-tree-table-default-height));
  flex-direction: column;
  border: 1px solid var(--app-surface-border);
  border-radius: var(--app-radius-base);
  background: var(--el-bg-color);
  color: var(--app-text-title);
  overflow: hidden;
}

.hyn-virtual-tree-table__progress {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  z-index: 12;
  height: 2px;
  pointer-events: none;
}

.hyn-virtual-tree-table__progress-track {
  height: 2px;
  background: transparent;
  overflow: hidden;
}

.hyn-virtual-tree-table__progress-bar {
  width: 100%;
  height: 100%;
  transform-origin: left center;
  background: var(--el-color-primary);
  transition: transform 0.16s ease;
}

.hyn-virtual-tree-table__progress-text {
  position: absolute;
  top: 8px;
  right: 12px;
  padding: 3px 8px;
  border-radius: var(--app-radius-base);
  background: var(--el-bg-color-overlay);
  box-shadow: var(--el-box-shadow-light);
  color: var(--el-text-color-secondary);
  font-size: 12px;
}

.hyn-virtual-tree-table__scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  background: linear-gradient(
    180deg,
    var(--tableHeaderBg) 0 var(--hyn-virtual-tree-table-header-height),
    var(--el-bg-color) var(--hyn-virtual-tree-table-header-height)
  );
  scrollbar-gutter: stable;
  scrollbar-width: thin;
  scrollbar-color: var(--hyn-virtual-tree-table-scrollbar-thumb) transparent;
}

.hyn-virtual-tree-table:hover .hyn-virtual-tree-table__scroll {
  scrollbar-color: var(--hyn-virtual-tree-table-scrollbar-thumb-hover) transparent;
}

.hyn-virtual-tree-table__scroll::-webkit-scrollbar {
  width: var(--hyn-virtual-tree-table-scrollbar-size);
  height: var(--hyn-virtual-tree-table-scrollbar-size);
}

.hyn-virtual-tree-table__scroll::-webkit-scrollbar-thumb {
  min-height: 42px;
  border: 3px solid transparent;
  border-radius: 999px;
  background-color: var(--hyn-virtual-tree-table-scrollbar-thumb);
  background-clip: content-box;
}

.hyn-virtual-tree-table:hover .hyn-virtual-tree-table__scroll::-webkit-scrollbar-thumb {
  background-color: var(--hyn-virtual-tree-table-scrollbar-thumb-hover);
}

.hyn-virtual-tree-table__scroll::-webkit-scrollbar-track {
  background: transparent;
}

.hyn-virtual-tree-table__header {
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

.hyn-virtual-tree-table__header-cell,
.hyn-virtual-tree-table__cell {
  display: flex;
  align-items: center;
  min-width: 0;
  height: var(--app-table-row-height);
  padding: 7px 12px;
  font-size: var(--app-font-size-base);
  line-height: var(--app-line-height-base);
  box-sizing: border-box;
}

.hyn-virtual-tree-table__header-cell.is-center,
.hyn-virtual-tree-table__cell.is-center {
  justify-content: center;
}

.hyn-virtual-tree-table__header-cell.is-right,
.hyn-virtual-tree-table__cell.is-right {
  justify-content: flex-end;
}

.hyn-virtual-tree-table__header-cell.is-sticky-right,
.hyn-virtual-tree-table__cell.is-sticky-right {
  position: sticky;
  right: 0;
  z-index: 4;
  background: inherit;
}

.hyn-virtual-tree-table:not(.is-horizontal-overflow) .hyn-virtual-tree-table__header-cell.is-sticky-right,
.hyn-virtual-tree-table:not(.is-horizontal-overflow) .hyn-virtual-tree-table__cell.is-sticky-right {
  position: static;
  z-index: auto;
}

.hyn-virtual-tree-table__header-cell.is-sticky-right {
  z-index: 8;
  background: var(--tableHeaderBg);
}

.hyn-virtual-tree-table__header-cell.is-action,
.hyn-virtual-tree-table__cell.is-action {
  padding-inline: 8px;
}

.hyn-virtual-tree-table__row {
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

.hyn-virtual-tree-table__row:hover {
  background: var(--hyn-virtual-tree-table-row-hover-bg);
}

.hyn-virtual-tree-table__row:hover .hyn-virtual-tree-table__cell.is-sticky-right {
  background: var(--hyn-virtual-tree-table-row-hover-bg);
}

.hyn-virtual-tree-table__body-spacer {
  position: relative;
  width: 100%;
}

.hyn-virtual-tree-table__tree-cell {
  display: flex;
  width: 100%;
  min-width: 0;
  align-items: center;
  gap: 4px;
}

.hyn-virtual-tree-table__toggle,
.hyn-virtual-tree-table__toggle-spacer {
  width: 20px;
  min-width: 20px;
  height: 24px;
}

.hyn-virtual-tree-table__toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  border-radius: var(--app-radius-sm);
  background: transparent;
  color: var(--el-text-color-secondary);
  cursor: pointer;
  transition:
    color 0.12s ease,
    background-color 0.12s ease;
}

.hyn-virtual-tree-table__toggle:disabled {
  cursor: progress;
  opacity: 0.84;
}

.hyn-virtual-tree-table__toggle:hover {
  background: var(--app-accent-subtle);
  color: var(--el-color-primary);
}

.hyn-virtual-tree-table__caret {
  width: 0;
  height: 0;
  border-top: 5px solid transparent;
  border-bottom: 5px solid transparent;
  border-left: 6px solid currentcolor;
  transform-origin: center;
  transition: transform 0.16s ease;
}

.hyn-virtual-tree-table__toggle.is-expanded .hyn-virtual-tree-table__caret {
  transform: rotate(90deg);
}

.hyn-virtual-tree-table__toggle.is-loading .hyn-virtual-tree-table__caret {
  width: 12px;
  height: 12px;
  border: 2px solid var(--el-color-primary-light-5);
  border-top-color: var(--el-color-primary);
  border-radius: 50%;
  animation: hyn-virtual-tree-table-spin 0.72s linear infinite;
}

.hyn-virtual-tree-table__cell-text {
  display: block;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.hyn-virtual-tree-table__cell.is-sticky-right .hyn-virtual-tree-table__cell-text,
.hyn-virtual-tree-table__cell.is-action .hyn-virtual-tree-table__cell-text {
  display: flex;
  width: 100%;
  justify-content: center;
  overflow: visible;
}

.hyn-virtual-tree-table__load-error {
  margin-left: 8px;
  color: var(--el-color-danger);
  font-size: 12px;
  white-space: nowrap;
}

.hyn-virtual-tree-table__empty {
  display: flex;
  height: 100%;
  min-height: 180px;
  align-items: center;
  justify-content: center;
  color: var(--el-text-color-secondary);
  font-size: var(--app-font-size-base);
}

.hyn-virtual-tree-table__skeleton {
  display: flex;
  flex-direction: column;
}

.hyn-virtual-tree-table__row.is-skeleton {
  position: static;
  transform: none;
}

.hyn-virtual-tree-table__skeleton-bar {
  display: block;
  height: 14px;
  border-radius: 999px;
  background: linear-gradient(
    90deg,
    var(--app-surface-muted) 0%,
    var(--el-fill-color-light) 46%,
    var(--app-surface-muted) 100%
  );
  background-size: 220% 100%;
  animation: hyn-virtual-tree-table-skeleton 1.1s ease-in-out infinite;
}

@keyframes hyn-virtual-tree-table-skeleton {
  0% {
    background-position: 100% 0;
  }

  100% {
    background-position: -100% 0;
  }
}

@keyframes hyn-virtual-tree-table-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
