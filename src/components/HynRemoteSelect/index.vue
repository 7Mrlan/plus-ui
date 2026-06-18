<template>
  <el-select-v2
    v-model="innerValue"
    class="hyn-remote-select"
    :options="selectOptions"
    :multiple="multiple"
    :loading="loading || resolving"
    :disabled="disabled"
    :clearable="clearable"
    :collapse-tags="collapseTags"
    :max-collapse-tags="maxCollapseTags"
    collapse-tags-tooltip
    :placeholder="placeholder"
    filterable
    remote
    :remote-method="handleRemoteSearch"
    @change="handleChange"
    @clear="handleClear"
    @visible-change="handleVisibleChange"
  />
</template>

<script setup lang="ts" generic="TRow, TQuery extends HynEntityPageQuery">
import { computed, ref, shallowRef, type Ref } from 'vue';
import type {
  HynEntityAdapter,
  HynEntityKey,
  HynEntityModelValue,
  HynEntityPageQuery,
  HynEntityRemoteOption
} from '@/components/HynEntityPicker/types';
import { useHynEntitySelection } from '@/components/HynEntityPicker/useHynEntitySelection';

const props = withDefaults(
  defineProps<{
    modelValue?: HynEntityModelValue;
    multiple?: boolean;
    adapter: HynEntityAdapter<TRow, TQuery>;
    searchParam: Extract<keyof TQuery, string>;
    pageSize?: number;
    placeholder?: string;
    disabled?: boolean;
    clearable?: boolean;
    collapseTags?: boolean;
    maxCollapseTags?: number;
  }>(),
  {
    modelValue: undefined,
    multiple: false,
    pageSize: 20,
    placeholder: '请选择',
    disabled: false,
    clearable: true,
    collapseTags: true,
    maxCollapseTags: 1
  }
);

const emit = defineEmits<{
  'update:modelValue': [value: HynEntityModelValue];
  change: [value: HynEntityModelValue, rows: TRow[]];
  clear: [];
}>();

const loadedRows = shallowRef<TRow[]>([]);
const loading = ref(false);
const keyword = ref('');

const {
  resolving,
  selectedRows,
  mergeRows,
  setSelectedRows,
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

const selectedOptions = computed<HynEntityRemoteOption[]>(() => selectedRows.value.map(row => toOption(row)));
const loadedOptions = computed<HynEntityRemoteOption[]>(() => loadedRows.value.map(row => toOption(row)));
const selectOptions = computed<HynEntityRemoteOption[]>(() => {
  const optionMap = new Map<HynEntityKey, HynEntityRemoteOption>();
  [...selectedOptions.value, ...loadedOptions.value].forEach(option => {
    optionMap.set(option.value, option);
  });
  return Array.from(optionMap.values());
});

const innerValue = computed({
  get: () => props.modelValue,
  set: (value: HynEntityModelValue) => {
    const valueKeys = Array.isArray(value) ? value.map(item => String(item)) : value === undefined || value === null ? [] : [String(value)];
    const rowMap = new Map<string, TRow>();
    [...selectedRows.value, ...loadedRows.value].forEach(row => {
      rowMap.set(String(props.adapter.getKey(row)), row);
    });
    const nextRows = valueKeys.map(key => rowMap.get(key)).filter((row): row is TRow => Boolean(row));
    setSelectedRows(nextRows);
  }
});

/** 将实体行转换为 el-select-v2 需要的 option 结构。 */
function toOption(row: TRow): HynEntityRemoteOption {
  return {
    value: props.adapter.getKey(row),
    label: props.adapter.getLabel(row),
    disabled: props.adapter.getDisabled?.(row) ?? false
  };
}

/** 根据关键字远程加载第一页候选项，并合并已选项回显缓存。 */
async function loadOptions(nextKeyword: string): Promise<void> {
  loading.value = true;
  keyword.value = nextKeyword;
  try {
    const query = props.adapter.createInitialQuery();
    query.pageNum = 1;
    query.pageSize = props.pageSize;
    (query as Record<string, unknown>)[props.searchParam] = nextKeyword;
    const page = await props.adapter.fetchPage(query);
    loadedRows.value = page.rows ?? [];
    mergeRows(loadedRows.value);
  } finally {
    loading.value = false;
  }
}

/** Element Plus 远程搜索入口。 */
function handleRemoteSearch(value: string): void {
  void loadOptions(value);
}

/** 下拉首次打开时加载默认第一页，避免空面板。 */
function handleVisibleChange(visible: boolean): void {
  if (visible && loadedRows.value.length === 0) {
    void loadOptions(keyword.value);
  }
}

/** change 由 computed setter 统一处理，这里保留事件闭环。 */
function handleChange(): void {}

/** 清空选择并通知调用方。 */
function handleClear(): void {
  clearSelectedRows();
  emit('clear');
}
</script>

<style lang="scss" scoped>
.hyn-remote-select {
  width: 100%;
}

.hyn-remote-select :deep(.el-select__wrapper) {
  align-items: center;
  overflow: hidden;
}

.hyn-remote-select :deep(.el-select__selection) {
  align-items: center;
  flex-wrap: nowrap;
  min-height: 24px;
  overflow: hidden;
}

.hyn-remote-select :deep(.el-select__selected-item) {
  align-items: center;
  height: 24px;
  min-width: 0;
}

.hyn-remote-select :deep(.el-tag) {
  display: inline-flex;
  max-width: 96px;
  align-items: center;
  height: 22px;
  line-height: 22px;
}

.hyn-remote-select :deep(.el-tag__content) {
  display: inline-flex;
  align-items: center;
  min-width: 0;
  line-height: 20px;
}

.hyn-remote-select :deep(.el-select__tags-text) {
  max-width: 62px;
  line-height: 20px;
}

.hyn-remote-select :deep(.el-tag__close) {
  position: static;
  display: inline-flex;
  width: 14px;
  min-width: 14px;
  height: 14px;
  align-items: center;
  justify-content: center;
  margin-left: 4px;
  visibility: visible;
}
</style>
