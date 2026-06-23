<template>
  <el-input :model-value="displayValue" disabled />
</template>

<script setup lang="ts">
import type { HynDialogDisplayField, HynDialogModel, HynDialogRendererProps } from '../types';
import { getDialogFieldValue } from '../utils';

const props = defineProps<HynDialogRendererProps>();

const displayField = computed(() => props.field as HynDialogDisplayField<HynDialogModel>);

const displayValue = computed(() => {
  if (displayField.value.formatter) {
    return String(displayField.value.formatter(props.model));
  }
  if (displayField.value.value !== undefined) {
    return String(displayField.value.value);
  }
  return String(getDialogFieldValue(props.model, props.field) ?? '');
});
</script>
