<template>
  <el-input-number
    v-model="modelValue"
    controls-position="right"
    :min="numberField.min"
    :max="numberField.max"
    :step="numberField.step"
    :precision="numberField.precision"
    :placeholder="resolvedPlaceholder"
    :disabled="disabled"
  />
</template>

<script setup lang="ts">
import { useAppI18n } from '@/utils/i18n';
import type { HynFormModel, HynFormNumberField, HynFormRendererProps } from '../types';
import { getFormFieldValue, setFormFieldValue } from '../utils';

const props = defineProps<HynFormRendererProps>();
const { t } = useAppI18n();

const numberField = computed(() => props.field as HynFormNumberField<HynFormModel>);
const resolvedPlaceholder = computed(
  () => numberField.value.placeholder || t('app.hynForm.inputPlaceholder', { label: numberField.value.label })
);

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
  get: () => toNumberValue(getFormFieldValue(props.model, props.field)),
  set: value => {
    setFormFieldValue(props.model, props.field, value);
  }
});
</script>
