<template>
  <el-select-v2
    v-if="flatten"
    v-model="innerValue"
    class="hyn-tree-select"
    :options="visibleFlatOptions"
    :placeholder="resolvedPlaceholder"
    :loading="resolvedLoading"
    :loading-text="resolvedLoadingText"
    :no-data-text="resolvedNoDataText"
    :disabled="disabled"
    :clearable="clearable"
    :filterable="filterable"
    :multiple="multiple"
    :collapse-tags="multiple && collapseTags"
    :max-collapse-tags="maxCollapseTags"
    :height="dropdownHeight"
    :item-height="optionHeight"
    placement="bottom-start"
    :fallback-placements="treeSelectFallbackPlacements"
    popper-class="hyn-tree-select-popper"
    collapse-tags-tooltip
    :teleported="teleported"
    scrollbar-always-on
    :remote="filterable"
    :debounce="120"
    remote-show-suffix
    :remote-method="handleFlatSearch"
    @change="handleChange"
    @clear="handleClear"
    @visible-change="handleVisibleChange"
    @focus="handleFocus"
  />
  <el-tree-select
    v-else
    v-model="innerValue"
    class="hyn-tree-select"
    :data="treeData"
    :props="resolvedNodeProps"
    :node-key="resolvedNodeKey"
    :value-key="resolvedValueKey"
    :placeholder="resolvedPlaceholder"
    :loading="resolvedLoading"
    :loading-text="resolvedLoadingText"
    :empty-text="resolvedNoDataText"
    :disabled="disabled"
    :clearable="clearable"
    :filterable="filterable"
    :check-strictly="checkStrictly"
    :show-checkbox="multiple"
    :multiple="multiple"
    :collapse-tags="multiple && collapseTags"
    :max-collapse-tags="maxCollapseTags"
    placement="bottom-start"
    :fallback-placements="treeSelectFallbackPlacements"
    popper-class="hyn-tree-select-popper"
    collapse-tags-tooltip
    :teleported="teleported"
    :render-after-expand="false"
    @change="handleChange"
    @clear="handleClear"
    @visible-change="handleVisibleChange"
    @focus="handleFocus"
  />
</template>

<script setup lang="ts">
import type { Placement } from '@popperjs/core';
import { computed } from 'vue';
import { useAppI18n } from '@/utils/i18n';
import type {
  HynTreeSelectEmits,
  HynTreeSelectModelValue,
  HynTreeSelectNodeProps,
  HynTreeSelectProps
} from './types';
import { useHynTreeSelectOptions } from './useHynTreeSelectOptions';

const props = withDefaults(defineProps<HynTreeSelectProps>(), {
  modelValue: undefined,
  data: () => [],
  props: undefined,
  nodeKey: undefined,
  valueKey: undefined,
  placeholder: undefined,
  loading: false,
  disabled: false,
  clearable: true,
  filterable: true,
  multiple: false,
  checkStrictly: true,
  filterDisabled: false,
  flatten: false,
  collapseTags: true,
  maxCollapseTags: 1,
  teleported: true,
  dropdownHeight: 274,
  optionHeight: 34
});

const emit = defineEmits<HynTreeSelectEmits>();
const { t } = useAppI18n();

const treeSelectFallbackPlacements: Placement[] = ['bottom-start'];

/** 表单未显式传入占位文案时，统一继承项目通用选择提示，避免业务页重复兜底。 */
const resolvedPlaceholder = computed(() => props.placeholder ?? t('common.select'));
/** 平铺虚拟列表和树形下拉共用的加载文案，只在组件内部派生，不暴露给业务页。 */
const resolvedLoadingText = computed(() => t('app.common.loading'));
/** 归一化 Element Plus 树节点字段协议，保证树形模式和平铺模式读取同一套字段。 */
const resolvedNodeProps = computed<HynTreeSelectNodeProps>(() => ({
  value: props.valueKey ?? props.props?.value ?? 'value',
  label: props.props?.label ?? 'label',
  children: props.props?.children ?? 'children',
  disabled: props.props?.disabled ?? 'disabled'
}));
/** 当前值字段优先遵循显式 `valueKey`，否则沿用节点协议中的 value 字段。 */
const resolvedValueKey = computed(() => props.valueKey ?? resolvedNodeProps.value.value ?? 'value');
/** 树组件节点主键和表单值字段保持一致，避免 checkedKeys 与 modelValue 使用不同标识。 */
const resolvedNodeKey = computed(() => props.nodeKey ?? resolvedValueKey.value);
/** 将外部树数据包装成响应式 getter，供平铺索引 composable 按引用变化重建缓存。 */
const sourceData = computed(() => props.data);
const sourceFilterDisabled = computed(() => props.filterDisabled);
const sourceFlatten = computed(() => props.flatten);
const {
  treeData,
  visibleFlatOptions,
  loading: optionsLoading,
  setFlatKeyword,
  ensureFlatOptionsReady
} = useHynTreeSelectOptions({
  data: sourceData,
  nodeProps: resolvedNodeProps,
  valueKey: resolvedValueKey,
  filterDisabled: sourceFilterDisabled,
  flatten: sourceFlatten
});
/** 合并外部业务加载态和平铺索引构建态，保证首次打开大树时下拉有明确反馈。 */
const resolvedLoading = computed(() => props.loading || optionsLoading.value);
/** 无数据文案随加载态切换，避免平铺索引构建期间误显示空结果。 */
const resolvedNoDataText = computed(() => (resolvedLoading.value ? resolvedLoadingText.value : t('app.common.noData')));
const innerValue = computed<HynTreeSelectModelValue>({
  get: () => normalizeModelValue(props.modelValue),
  set: value => {
    emit('update:modelValue', normalizeModelValue(value));
  }
});

/** Select V2 平铺模式的本地搜索入口。 */
function handleFlatSearch(keyword: string): void {
  setFlatKeyword(keyword);
}

/** 根据单选或多选模式归一化绑定值，保持表单模型形态稳定。 */
function normalizeModelValue(value: HynTreeSelectModelValue): HynTreeSelectModelValue {
  if (props.multiple) {
    if (Array.isArray(value)) {
      return value;
    }
    return value === undefined || value === null || value === '' ? [] : [value];
  }
  if (Array.isArray(value)) {
    return value[0];
  }
  return value === null ? undefined : value;
}

/** 选择变化时透传归一化后的值。 */
function handleChange(value: HynTreeSelectModelValue): void {
  emit('change', normalizeModelValue(value));
}

/** 清空时按当前模式写回空数组或 undefined。 */
function handleClear(): void {
  emit('update:modelValue', props.multiple ? [] : undefined);
  emit('clear');
}

/** 下拉展开状态透传给上层业务适配器。 */
function handleVisibleChange(visible: boolean): void {
  if (visible) {
    ensureFlatOptionsReady('active');
  }
  emit('visible-change', visible);
}

/** 输入聚焦时通知上层可提前加载远程树数据。 */
function handleFocus(): void {
  ensureFlatOptionsReady('active');
  emit('focus');
}
</script>

<style lang="scss" scoped>
.hyn-tree-select {
  width: 100%;
}

.hyn-tree-select :deep(.el-select__wrapper) {
  align-items: center;
  overflow: hidden;
}

.hyn-tree-select :deep(.el-select__selection) {
  align-items: center;
  flex-wrap: nowrap;
  min-height: 24px;
  overflow: hidden;
}

.hyn-tree-select :deep(.el-select__selected-item) {
  align-items: center;
  height: 24px;
  min-width: 0;
}

.hyn-tree-select :deep(.el-select__input-wrapper) {
  align-items: center;
  height: 24px;
}

.hyn-tree-select :deep(.el-select__input) {
  height: 24px;
  line-height: 24px;
}

.hyn-tree-select :deep(.el-select__placeholder) {
  top: 0;
  display: flex;
  align-items: center;
  height: 100%;
  line-height: 1;
  transform: none;
}

.hyn-tree-select :deep(.el-tag) {
  display: inline-flex;
  max-width: 96px;
  align-items: center;
  height: 22px;
  line-height: 22px;
}

.hyn-tree-select :deep(.el-tag__content) {
  display: inline-flex;
  align-items: center;
  min-width: 0;
  line-height: 20px;
}

.hyn-tree-select :deep(.el-select__tags-text) {
  max-width: 62px;
  line-height: 20px;
}

.hyn-tree-select :deep(.el-tag__close) {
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

:global(.hyn-tree-select-popper.el-tree-select__popper .el-select-dropdown__wrap) {
  max-height: 274px;
}
</style>
