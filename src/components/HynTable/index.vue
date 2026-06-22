<template>
  <el-table
    ref="tableRef"
    v-loading="loading"
    class="hyn-table data-table"
    border
    :data="rows"
    :row-key="getElementRowKey"
    :height="height"
    :highlight-current-row="currentRowKey !== null"
    :row-class-name="getRowClassName"
    :empty-text="emptyText"
    @selection-change="handleSelectionChange"
    @row-click="row => emit('row-click', row)"
  >
    <el-table-column
      v-if="selectionEnabled"
      type="selection"
      width="55"
      align="center"
      reserve-selection
    />
    <el-table-column
      v-for="column in displayColumns"
      :key="column.key"
      :label="column.label"
      :prop="column.prop"
      :type="getElementColumnType(column)"
      :width="getColumnWidth(column)"
      :min-width="column.minWidth"
      :align="column.align ?? 'center'"
      :fixed="column.fixed"
      :show-overflow-tooltip="false"
      :class-name="getColumnClassName(column)"
    >
      <template #default="scope">
        <HynTableActionCell
          v-if="column.actions !== undefined"
          :row="scope.row"
          :actions="column.actions"
        />
        <span v-else-if="column.type === 'index'">{{ scope.$index + 1 }}</span>
        <HynTableOverflowCell
          v-else-if="shouldWrapOverflowTooltip(column)"
          :content="formatCellValue(scope.row, column, scope.$index)"
        >
          <slot
            v-if="column.slot"
            :name="getSlotName(column)"
            :row="scope.row"
            :row-index="scope.$index"
            :value="resolveColumnValue(scope.row, column)"
            :column="column"
          >
            {{ formatCellValue(scope.row, column, scope.$index) }}
          </slot>
          <span v-else>{{ formatCellValue(scope.row, column, scope.$index) }}</span>
        </HynTableOverflowCell>
        <slot
          v-else-if="column.slot"
          :name="getSlotName(column)"
          :row="scope.row"
          :row-index="scope.$index"
          :value="resolveColumnValue(scope.row, column)"
          :column="column"
        >
          {{ formatCellValue(scope.row, column, scope.$index) }}
        </slot>
        <span v-else>{{ formatCellValue(scope.row, column, scope.$index) }}</span>
      </template>
    </el-table-column>
  </el-table>
</template>

<script setup lang="ts" generic="TRow">
import { computed, ref, watch } from 'vue';
import { parseTime } from '@/utils/platform';
import HynTableActionCell from './HynTableActionCell.vue';
import HynTableOverflowCell from './HynTableOverflowCell.vue';
import type { HynTableColumn, HynTableKey, HynTableSelectionChange, HynTableSlotScope } from './types';

const props = withDefaults(
  defineProps<{
    rows: TRow[];
    columns: HynTableColumn<TRow>[];
    rowKey: (row: TRow) => HynTableKey;
    actions?: HynTableColumn<TRow>['actions'];
    selectedRowKeys?: HynTableKey[];
    currentRowKey?: HynTableKey | null;
    loading?: boolean;
    emptyText?: string;
    height?: string | number;
    showSelection?: boolean;
    selection?: boolean;
  }>(),
  {
    actions: undefined,
    selectedRowKeys: () => [],
    currentRowKey: null,
    loading: false,
    emptyText: '暂无数据',
    height: undefined,
    showSelection: false,
    selection: false
  }
);

const emit = defineEmits<{
  'update:selectedRowKeys': [selectedRowKeys: HynTableKey[]];
  'selection-change': [payload: HynTableSelectionChange<TRow>];
  'row-click': [row: TRow];
}>();

defineSlots<Record<string, (props: HynTableSlotScope<TRow>) => unknown>>();

const tableRef = ref<ElTableInstance>();
const actionButtonSize = 28;
const actionButtonGap = 8;
const actionColumnPadding = 32;
const actionColumnMinWidth = 96;
const appendedActionColumnKey = '__hyn_actions';
const dateColumnWidth = 180;
const selectedKeySet = computed(() => new Set(props.selectedRowKeys.map(key => String(key))));
const selectionEnabled = computed(() => props.showSelection || props.selection);
const displayColumns = computed(() => {
  if (!props.actions || props.actions.length === 0) {
    return props.columns;
  }
  return [
    ...props.columns,
    {
      key: appendedActionColumnKey,
      label: '操作',
      align: 'center',
      fixed: 'right',
      actions: props.actions
    } satisfies HynTableColumn<TRow>
  ];
});

watch(
  () => [props.rows, props.selectedRowKeys] as const,
  () => {
    syncSelection();
  },
  { flush: 'post', deep: false }
);

/** 根据外部选中主键同步 Element Plus 表格选择态。 */
function syncSelection(): void {
  const table = tableRef.value;
  if (!table || !selectionEnabled.value) {
    return;
  }
  props.rows.forEach(row => {
    table.toggleRowSelection(row, selectedKeySet.value.has(String(props.rowKey(row))));
  });
}

/** 将 HYN 对外支持的数字或字符串主键转换为 Element Plus Table 需要的稳定字符串主键。 */
function getElementRowKey(row: TRow): string {
  return String(props.rowKey(row));
}

/** 解析列对应的 Element Plus 原生列类型。 */
function getElementColumnType(column: HynTableColumn<TRow>): 'index' | undefined {
  if (column.type === 'index') {
    return 'index';
  }
  return undefined;
}

/** 计算操作列宽度，避免业务页重复手写按钮宽度。 */
function getActionColumnWidth(actionCount: number): number {
  const normalizedCount = Math.max(1, actionCount);
  return Math.max(
    actionColumnMinWidth,
    normalizedCount * actionButtonSize + (normalizedCount - 1) * actionButtonGap + actionColumnPadding
  );
}

/** 日期列和操作列都有稳定默认宽度，普通列交给业务列配置或 Element Plus 自适应。 */
function getColumnWidth(column: HynTableColumn<TRow>): string | number | undefined {
  if (column.width !== undefined) {
    return column.width;
  }
  if (column.actions !== undefined) {
    return getActionColumnWidth(column.actions.length);
  }
  if (column.type === 'date') {
    return dateColumnWidth;
  }
  return undefined;
}

/** 操作列复用全局固定按钮样式。 */
function getColumnClassName(column: HynTableColumn<TRow>): string | undefined {
  if (column.actions !== undefined || column.type === 'actions') {
    return 'small-padding fixed-width';
  }
  return undefined;
}

/** 默认文本和日期列启用真实溢出 tooltip；slot 列必须显式声明 tooltip 才包裹。 */
function shouldWrapOverflowTooltip(column: HynTableColumn<TRow>): boolean {
  if (column.actions !== undefined || column.type === 'index') {
    return false;
  }
  if (column.slot) {
    return column.tooltip === true;
  }
  return column.tooltip !== false;
}

function getSlotName(column: HynTableColumn<TRow>): string {
  return column.slot ?? column.key;
}

function resolveColumnValue(row: TRow, column: HynTableColumn<TRow>): unknown {
  if (!column.prop || row === null || typeof row !== 'object') {
    return '';
  }
  return (row as Record<string, unknown>)[column.prop];
}

/** 将单元格值格式化为可展示文本，日期列统一套项目既有 parseTime。 */
function formatCellValue(row: TRow, column: HynTableColumn<TRow>, rowIndex: number): string {
  const value = resolveColumnValue(row, column);
  if (column.formatter) {
    const formatted = column.formatter({ row, rowIndex, value });
    return formatted === undefined || formatted === null ? '' : String(formatted);
  }
  if (column.type === 'date') {
    return parseTime(value, column.dateFormat) ?? '';
  }
  return value === undefined || value === null ? '' : String(value);
}

/** 标记当前业务行，视觉跟 Element Plus current-row token 保持一致。 */
function getRowClassName({ row }: { row: TRow }): string {
  if (props.currentRowKey === null || props.currentRowKey === undefined) {
    return '';
  }
  return String(props.rowKey(row)) === String(props.currentRowKey) ? 'current-row' : '';
}

/** 将 Element Plus 选择数组转换成稳定主键和完整行，供列表页批量按钮复用。 */
function handleSelectionChange(selectedRows: TRow[]): void {
  const selectedRowKeys = selectedRows.map(row => props.rowKey(row));
  emit('update:selectedRowKeys', selectedRowKeys);
  emit('selection-change', {
    selectedRows,
    selectedRowKeys
  });
}

defineExpose({
  clearSelection: () => tableRef.value?.clearSelection(),
  toggleRowSelection: (row: unknown, selected?: boolean) => tableRef.value?.toggleRowSelection(row, selected)
});
</script>

<style lang="scss" scoped>
.hyn-table {
  width: 100%;
}

.hyn-table :deep(.hyn-table-action-cell) {
  min-height: 28px;
}

.hyn-table :deep(.el-table__cell.el-table-fixed-column--left),
.hyn-table :deep(.el-table__cell.el-table-fixed-column--right) {
  background: var(--el-table-tr-bg-color, var(--el-bg-color));
}

.hyn-table :deep(.el-table__body tr:hover > .el-table__cell.el-table-fixed-column--left),
.hyn-table :deep(.el-table__body tr:hover > .el-table__cell.el-table-fixed-column--right) {
  background: var(--el-table-row-hover-bg-color);
}

.hyn-table :deep(.el-table__body tr.current-row > .el-table__cell.el-table-fixed-column--left),
.hyn-table :deep(.el-table__body tr.current-row > .el-table__cell.el-table-fixed-column--right) {
  background: var(--el-table-current-row-bg-color, var(--el-color-primary-light-9));
}

.hyn-table :deep(.el-table__header .el-table__cell.el-table-fixed-column--left),
.hyn-table :deep(.el-table__header .el-table__cell.el-table-fixed-column--right) {
  background: var(--el-table-header-bg-color);
}
</style>
