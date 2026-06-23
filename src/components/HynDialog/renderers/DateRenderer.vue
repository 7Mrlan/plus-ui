<template>
  <el-date-picker
    v-model="modelValue"
    :type="datePickerType"
    :value-format="dateField.valueFormat"
    :format="dateField.format"
    :placeholder="dateField.placeholder || `请选择${dateField.label}`"
    :start-placeholder="dateField.startPlaceholder || '开始日期'"
    :end-placeholder="dateField.endPlaceholder || '结束日期'"
    :range-separator="dateField.rangeSeparator || '-'"
    :default-time="dateField.defaultTime"
    :clearable="dateField.clearable !== false"
    :disabled="disabled"
  />
</template>

<script setup lang="ts">
import type { DatePickerType } from 'element-plus';
import type { HynDialogDateField, HynDialogDateValue, HynDialogModel, HynDialogRendererProps } from '../types';
import { getDialogFieldValue, setDialogFieldValue } from '../utils';

const props = defineProps<HynDialogRendererProps>();

const dateField = computed(() => props.field as HynDialogDateField<HynDialogModel>);
const datePickerType = computed<DatePickerType>(
  () => dateField.value.dateType || (dateField.value.type === 'dateRange' ? 'daterange' : 'date')
);

const modelValue = computed<HynDialogDateValue | undefined>({
  get: () => getDialogFieldValue(props.model, props.field) as HynDialogDateValue | undefined,
  set: value => {
    setDialogFieldValue(props.model, props.field, value);
  }
});
</script>
