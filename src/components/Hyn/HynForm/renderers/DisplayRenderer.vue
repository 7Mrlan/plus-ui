<template>
  <el-input :model-value="displayValue" disabled />
</template>

<script setup lang="ts">
import type { HynFormDisplayField, HynFormModel, HynFormRendererProps } from '../types';
import { getFormFieldValue } from '../utils';

const props = defineProps<HynFormRendererProps>();

const displayField = computed(() => props.field as HynFormDisplayField<HynFormModel>);

const displayValue = computed(() => {
  if (displayField.value.formatter) {
    return String(displayField.value.formatter(props.model));
  }
  if (displayField.value.value !== undefined) {
    return String(displayField.value.value);
  }
  return String(getFormFieldValue(props.model, props.field) ?? '');
});
</script>
