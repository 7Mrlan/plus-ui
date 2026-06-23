<template>
  <el-radio-group v-if="field.type === 'radio'" v-model="modelValue" :disabled="disabled">
    <el-radio v-for="option in options" :key="String(option.value)" :value="option.value" :disabled="option.disabled">
      {{ option.label }}
    </el-radio>
  </el-radio-group>
  <el-checkbox-group v-else v-model="checkboxValue" :disabled="disabled">
    <el-checkbox
      v-for="option in options"
      :key="String(option.value)"
      :value="option.value"
      :disabled="option.disabled"
    >
      {{ option.label }}
    </el-checkbox>
  </el-checkbox-group>
</template>

<script setup lang="ts">
import type {
  HynDialogCheckboxField,
  HynDialogCheckboxValue,
  HynDialogModel,
  HynDialogOptionValue,
  HynDialogRadioField,
  HynDialogRendererProps
} from '../types';
import { getDialogFieldValue, resolveDialogOptions, setDialogFieldValue } from '../utils';

const props = defineProps<HynDialogRendererProps>();

const choiceField = computed(
  () => props.field as HynDialogRadioField<HynDialogModel> | HynDialogCheckboxField<HynDialogModel>
);
const options = computed(() => resolveDialogOptions(choiceField.value.options, props.model));

const modelValue = computed<HynDialogOptionValue | undefined>({
  get: () => getDialogFieldValue(props.model, props.field) as HynDialogOptionValue | undefined,
  set: value => {
    setDialogFieldValue(props.model, props.field, value);
  }
});

const checkboxValue = computed<HynDialogCheckboxValue[]>({
  get: () => {
    const value = getDialogFieldValue(props.model, props.field);
    return Array.isArray(value)
      ? (value.filter(item => typeof item === 'string' || typeof item === 'number') as HynDialogCheckboxValue[])
      : [];
  },
  set: value => {
    setDialogFieldValue(props.model, props.field, value);
  }
});
</script>
