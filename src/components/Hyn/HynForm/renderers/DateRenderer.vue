<template>
  <el-date-picker
    v-model="modelValue"
    :type="datePickerType"
    :value-format="dateField.valueFormat"
    :format="dateField.format"
    :placeholder="resolvedPlaceholder"
    :start-placeholder="resolvedStartPlaceholder"
    :end-placeholder="resolvedEndPlaceholder"
    :range-separator="dateField.rangeSeparator || '-'"
    :default-time="dateField.defaultTime"
    :clearable="dateField.clearable !== false"
    :disabled="disabled"
  />
</template>

<script setup lang="ts">
import type { DatePickerType } from 'element-plus';
import { useAppI18n } from '@/utils/i18n';
import type { HynFormDateField, HynFormDateValue, HynFormModel, HynFormRendererProps } from '../types';
import { getFormFieldValue, setFormFieldValue } from '../utils';

const props = defineProps<HynFormRendererProps>();
const { t } = useAppI18n();

const dateField = computed(() => props.field as HynFormDateField<HynFormModel>);
const datePickerType = computed<DatePickerType>(
  () => dateField.value.dateType || (dateField.value.type === 'dateRange' ? 'daterange' : 'date')
);
const resolvedPlaceholder = computed(
  () => dateField.value.placeholder || t('app.hynForm.selectPlaceholder', { label: dateField.value.label })
);
const resolvedStartPlaceholder = computed(() => dateField.value.startPlaceholder || t('app.common.startDate'));
const resolvedEndPlaceholder = computed(() => dateField.value.endPlaceholder || t('app.common.endDate'));

const modelValue = computed<HynFormDateValue | undefined>({
  get: () => getFormFieldValue(props.model, props.field) as HynFormDateValue | undefined,
  set: value => {
    setFormFieldValue(props.model, props.field, value);
  }
});
</script>
