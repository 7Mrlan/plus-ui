<template>
  <el-tree-select
    v-model="modelValue"
    :data="treeField.data"
    :props="treeField.props"
    :value-key="treeField.valueKey"
    :placeholder="resolvedPlaceholder"
    :check-strictly="treeField.checkStrictly !== false"
    :clearable="treeField.clearable !== false"
    :disabled="disabled"
  />
</template>

<script setup lang="ts">
import { useAppI18n } from '@/utils/i18n';
import type { HynFormModel, HynFormRendererProps, HynFormTreeSelectField } from '../types';
import { getFormFieldValue, setFormFieldValue } from '../utils';

const props = defineProps<HynFormRendererProps>();
const { t } = useAppI18n();

// 将通用 HYN 字段收敛为当前渲染器的字段契约，避免模板读取不属于该控件的配置。
const treeField = computed(() => props.field as HynFormTreeSelectField<HynFormModel>);
// 占位文案按字段配置优先，未配置时才使用统一 i18n 默认值。
const resolvedPlaceholder = computed(
  () => treeField.value.placeholder || t('app.hynForm.selectPlaceholder', { label: treeField.value.label })
);

// 渲染器和 HYN 表单 model 的 v-model 桥接点，Element Plus 写回必须落到 field.key 对应字段。
const modelValue = computed<unknown>({
  get: () => getFormFieldValue(props.model, props.field),
  set: value => {
    setFormFieldValue(props.model, props.field, value);
  }
});
</script>
