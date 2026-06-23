<template>
  <el-select
    v-model="modelValue"
    :placeholder="selectField.placeholder || `请选择${selectField.label}`"
    :clearable="selectField.clearable !== false"
    :multiple="selectField.multiple"
    :filterable="selectField.filterable"
    :collapse-tags="selectField.collapseTags !== false"
    :max-collapse-tags="selectField.maxCollapseTags || 1"
    collapse-tags-tooltip
    :disabled="disabled"
  >
    <el-option
      v-for="option in options"
      :key="String(option.value)"
      :label="option.label"
      :value="option.value"
      :disabled="option.disabled"
    />
  </el-select>
</template>

<script setup lang="ts">
import type { HynDialogModel, HynDialogOptionValue, HynDialogRendererProps, HynDialogSelectField } from '../types';
import { getDialogFieldValue, resolveDialogOptions, setDialogFieldValue } from '../utils';

const props = defineProps<HynDialogRendererProps>();

const selectField = computed(() => props.field as HynDialogSelectField<HynDialogModel>);
const options = computed(() => resolveDialogOptions(selectField.value.options, props.model));

const modelValue = computed<HynDialogOptionValue | HynDialogOptionValue[] | undefined>({
  get: () => getDialogFieldValue(props.model, props.field) as HynDialogOptionValue | HynDialogOptionValue[] | undefined,
  set: value => {
    setDialogFieldValue(props.model, props.field, value);
  }
});
</script>
