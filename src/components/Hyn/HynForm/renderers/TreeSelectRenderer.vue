<template>
  <el-tree-select
    v-model="modelValue"
    :data="treeField.data"
    :props="treeField.props"
    :value-key="treeField.valueKey"
    :placeholder="treeField.placeholder || `请选择${treeField.label}`"
    :check-strictly="treeField.checkStrictly !== false"
    :clearable="treeField.clearable !== false"
    :disabled="disabled"
  />
</template>

<script setup lang="ts">
import type { HynFormModel, HynFormRendererProps, HynFormTreeSelectField } from '../types';
import { getFormFieldValue, setFormFieldValue } from '../utils';

const props = defineProps<HynFormRendererProps>();

const treeField = computed(() => props.field as HynFormTreeSelectField<HynFormModel>);

const modelValue = computed<unknown>({
  get: () => getFormFieldValue(props.model, props.field),
  set: value => {
    setFormFieldValue(props.model, props.field, value);
  }
});
</script>
