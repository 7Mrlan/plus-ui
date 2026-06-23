<template>
  <el-switch
    v-model="modelValue"
    :active-value="switchField.activeValue ?? true"
    :inactive-value="switchField.inactiveValue ?? false"
    :active-text="switchField.activeText"
    :inactive-text="switchField.inactiveText"
    :disabled="disabled"
  />
</template>

<script setup lang="ts">
import type { HynDialogModel, HynDialogOptionValue, HynDialogRendererProps, HynDialogSwitchField } from '../types';
import { getDialogFieldValue, setDialogFieldValue } from '../utils';

const props = defineProps<HynDialogRendererProps>();

const switchField = computed(() => props.field as HynDialogSwitchField<HynDialogModel>);

const modelValue = computed<HynDialogOptionValue | undefined>({
  get: () => getDialogFieldValue(props.model, props.field) as HynDialogOptionValue | undefined,
  set: value => {
    setDialogFieldValue(props.model, props.field, value);
  }
});
</script>
