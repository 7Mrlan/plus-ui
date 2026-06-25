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
import type { HynFormModel, HynFormOptionValue, HynFormRendererProps, HynFormSwitchField } from '../types';
import { getFormFieldValue, setFormFieldValue } from '../utils';

const props = defineProps<HynFormRendererProps>();

const switchField = computed(() => props.field as HynFormSwitchField<HynFormModel>);

const modelValue = computed<HynFormOptionValue | undefined>({
  get: () => getFormFieldValue(props.model, props.field) as HynFormOptionValue | undefined,
  set: value => {
    setFormFieldValue(props.model, props.field, value);
  }
});
</script>
