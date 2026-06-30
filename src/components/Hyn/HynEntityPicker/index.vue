<template>
  <el-dialog
    :model-value="visible"
    :title="title"
    :width="dialogWidth"
    :top="dialogTop"
    append-to-body
    class="hyn-entity-picker-dialog"
    @update:model-value="value => emit('update:visible', value)"
    @closed="handleClosed"
  >
    <div class="p-2 hyn-entity-picker">
      <el-card shadow="hover" class="search-panel selector-card hyn-entity-picker__search-card">
        <el-form ref="queryFormRef" :model="queryParams" :inline="true" class="query-form">
          <el-form-item v-for="field in searchFields" :key="field.key" :label="field.label" :prop="field.key">
            <el-input
              :model-value="getQueryFieldValue(field.key)"
              :placeholder="field.placeholder"
              clearable
              @update:model-value="value => setQueryFieldValue(field.key, value)"
              @keyup.enter="handleQuery"
            />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" icon="Search" @click="handleQuery">{{ t('app.common.search') }}</el-button>
            <el-button icon="Refresh" @click="resetQuery">{{ t('app.common.reset') }}</el-button>
          </el-form-item>
        </el-form>
      </el-card>

      <el-card shadow="hover" class="table-panel selector-card hyn-entity-picker__table-card">
        <template v-if="showSelectedTags" #header>
          <div class="toolbar-shell selector-header">
            <div class="table-heading">
              <h3>{{ title }}</h3>
              <p>{{ t('app.table.totalSelected', { total, selected: selectedRows.length }) }}</p>
            </div>
            <div v-if="selectedRows.length" class="selector-tags">
              <el-tag v-for="row in selectedRows" :key="adapter.getKey(row)" closable @close="removeSelectedKey(adapter.getKey(row))">
                {{ adapter.getLabel(row) }}
              </el-tag>
            </div>
          </div>
        </template>

        <hyn-virtual-table
          class="selector-table"
          :rows="rows"
          :columns="columns"
          :row-key="adapter.getKey"
          :selected-row-keys="selectedRowKeys"
          :loading="loading || resolving"
          :multiple="multiple"
          :row-disabled="isRowDisabled"
          selection
          :empty-text="resolvedEmptyText"
          @selection-change="handleSelectionChange"
          @select-all-change="handleSelectAllChange"
        >
          <template v-for="slotName in columnSlotNames" :key="slotName" #[slotName]="slotScope">
            <slot :name="slotName" v-bind="slotScope" />
          </template>
        </hyn-virtual-table>

        <pagination
          v-if="total > 0"
          v-model:page="queryParams.pageNum"
          v-model:limit="queryParams.pageSize"
          :total="total"
          @pagination="loadRows"
        />
      </el-card>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" :disabled="selectedRows.length === 0" @click="handleConfirm">
          {{ t('common.confirm') }}
        </el-button>
        <el-button @click="handleCancel">{{ t('common.cancel') }}</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts" generic="TRow, TQuery extends HynEntityPageQuery">
import { computed, reactive, ref, shallowRef, watch, type Ref } from 'vue';
import { useAppI18n } from '@/utils/i18n';
import HynVirtualTable from '../HynVirtualTable/index.vue';
import type { HynVirtualTableKey, HynVirtualTableSelectAllChange, HynVirtualTableSelectionChange } from '../HynVirtualTable/types';
import type {
  HynEntityAdapter,
  HynEntityModelValue,
  HynEntityPageQuery,
  HynEntityPickerColumn,
  HynEntitySearchField
} from './types';
import { useHynEntitySelection } from '../composables/useHynEntitySelection';

const props = withDefaults(
  defineProps<{
    modelValue?: HynEntityModelValue;
    visible: boolean;
    title: string;
    multiple?: boolean;
    adapter: HynEntityAdapter<TRow, TQuery>;
    columns: HynEntityPickerColumn<TRow>[];
    searchFields: HynEntitySearchField<TQuery>[];
    pageSize?: number;
    emptyText?: string;
    dialogWidth?: string;
    dialogTop?: string;
    showSelectedTags?: boolean;
  }>(),
  {
    modelValue: undefined,
    multiple: true,
    pageSize: 10,
    emptyText: undefined,
    dialogWidth: 'min(800px, calc(100vw - 32px))',
    dialogTop: '15vh',
    showSelectedTags: false
  }
);

const emit = defineEmits<{
  'update:modelValue': [value: HynEntityModelValue];
  'update:visible': [value: boolean];
  confirm: [rows: TRow[], value: HynEntityModelValue];
  cancel: [];
  change: [value: HynEntityModelValue, rows: TRow[]];
}>();

const queryFormRef = ref<ElFormInstance>();
const { t } = useAppI18n();
const rows = shallowRef<TRow[]>([]);
const loading = ref(false);
const total = ref(0);
const queryParams = reactive<TQuery>(props.adapter.createInitialQuery());

const {
  resolving,
  selectedRows,
  normalizedSelectedKeys,
  mergeRows,
  setRowSelected,
  removeSelectedKey,
  clearSelectedRows
} = useHynEntitySelection<TRow>(
  {
    multiple: computed(() => props.multiple),
    modelValue: computed(() => props.modelValue) as Ref<HynEntityModelValue>,
    adapter: computed(() => props.adapter) as Ref<HynEntityAdapter<TRow, TQuery>>
  },
  payload => {
    emit('update:modelValue', payload.value);
    emit('change', payload.value, payload.rows);
  }
);

const selectedRowKeys = computed<HynVirtualTableKey[]>(() => normalizedSelectedKeys.value);
const columnSlotNames = computed(() => props.columns.map(column => column.slot).filter((slot): slot is string => Boolean(slot)));
const resolvedEmptyText = computed(() => props.emptyText ?? t('app.common.noData'));

/** 合并初始查询条件，保证分页参数和默认 pageSize 一致。 */
function resetQueryParams(): void {
  const initialQuery = props.adapter.createInitialQuery();
  Object.keys(queryParams).forEach(key => {
    delete queryParams[key];
  });
  Object.assign(queryParams, initialQuery, {
    pageNum: 1,
    pageSize: props.pageSize
  });
}

/** 远程加载实体分页，并把当前页数据并入回显缓存。 */
async function loadRows(): Promise<void> {
  loading.value = true;
  try {
    const page = await props.adapter.fetchPage({ ...queryParams } as TQuery);
    rows.value = page.rows ?? [];
    total.value = page.total ?? 0;
    mergeRows(rows.value);
  } finally {
    loading.value = false;
  }
}

/** 搜索按钮操作。 */
function handleQuery(): void {
  queryParams.pageNum = 1;
  void loadRows();
}

/** 读取动态搜索字段值，规避模板直接索引泛型 query 的类型限制。 */
function getQueryFieldValue(key: string): string {
  return String((queryParams as Record<string, unknown>)[key] ?? '');
}

/** 写入动态搜索字段值，搜索字段只承载文本查询条件。 */
function setQueryFieldValue(key: string, value: string | number): void {
  (queryParams as Record<string, unknown>)[key] = value;
}

/** 重置查询条件并刷新列表。 */
function resetQuery(): void {
  queryFormRef.value?.resetFields();
  resetQueryParams();
  void loadRows();
}

/** 单行选择变化。 */
function handleSelectionChange(payload: HynVirtualTableSelectionChange<TRow>): void {
  setRowSelected(payload.row, payload.selected);
}

/** 当前页全选变化。 */
function handleSelectAllChange(payload: HynVirtualTableSelectAllChange<TRow>): void {
  payload.rows.forEach(row => setRowSelected(row, payload.selected));
}

/** 透传实体适配器的禁用规则，保持远程下拉和弹窗选择语义一致。 */
function isRowDisabled(row: TRow): boolean {
  return props.adapter.getDisabled?.(row) ?? false;
}

/** 取消选择弹窗。 */
function handleCancel(): void {
  emit('cancel');
  emit('update:visible', false);
}

/** 确认选择并返回完整实体行。 */
function handleConfirm(): void {
  emit('confirm', selectedRows.value, props.modelValue);
  emit('update:visible', false);
}

/** 弹窗完全关闭后清理本次查询状态，避免旧条件污染下一次打开。 */
function handleClosed(): void {
  rows.value = [];
  total.value = 0;
}

watch(
  () => props.visible,
  visible => {
    if (visible) {
      resetQueryParams();
      void loadRows();
    }
  }
);
</script>

<style lang="scss" scoped>
@use '@/assets/styles/components/selector-dialog' as selectorDialog;

@include selectorDialog.shell-gap('.hyn-entity-picker');
@include selectorDialog.card-shell;
@include selectorDialog.selector-header-tags(992px);
@include selectorDialog.dialog-body-padding('hyn-entity-picker-dialog');
@include selectorDialog.selector-table;

.hyn-entity-picker {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  background: var(--app-surface-bg);
}

.hyn-entity-picker__table-card {
  min-height: 270px;
}

@media (max-height: 720px) {
  .hyn-entity-picker__table-card {
    min-height: 250px;
  }
}
</style>
