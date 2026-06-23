<template>
  <el-input-number
    v-model="modelValue"
    controls-position="right"
    :min="numberField.min"
    :max="numberField.max"
    :step="numberField.step"
    :precision="numberField.precision"
    :placeholder="numberField.placeholder || `请输入${numberField.label}`"
    :disabled="disabled"
  />
</template>

<script setup lang="ts">
import type { HynDialogModel, HynDialogNumberField, HynDialogRendererProps } from '../types';
import { getDialogFieldValue, setDialogFieldValue } from '../utils';

const props = defineProps<HynDialogRendererProps>();

const numberField = computed(() => props.field as HynDialogNumberField<HynDialogModel>);

/**
 * 将表单值转换为数字输入框可接收的模型值。
 */
function toNumberValue(value: unknown): number | undefined {
  if (typeof value === 'number') {
    return value;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    return Number(value);
  }
  return undefined;
}

const modelValue = computed<number | undefined>({
  get: () => toNumberValue(getDialogFieldValue(props.model, props.field)),
  set: value => {
    setDialogFieldValue(props.model, props.field, value);
  }
});
</script>
