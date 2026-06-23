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
import type { HynDialogModel, HynDialogRendererProps, HynDialogTreeSelectField } from '../types';
import { getDialogFieldValue, setDialogFieldValue } from '../utils';

const props = defineProps<HynDialogRendererProps>();

const treeField = computed(() => props.field as HynDialogTreeSelectField<HynDialogModel>);

const modelValue = computed<unknown>({
  get: () => getDialogFieldValue(props.model, props.field),
  set: value => {
    setDialogFieldValue(props.model, props.field, value);
  }
});
</script>
