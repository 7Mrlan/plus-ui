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
  HynFormCheckboxField,
  HynFormCheckboxValue,
  HynFormModel,
  HynFormOptionValue,
  HynFormRadioField,
  HynFormRendererProps
} from '../types';
import { getFormFieldValue, resolveFormOptions, setFormFieldValue } from '../utils';

const props = defineProps<HynFormRendererProps>();

const choiceField = computed(
  () => props.field as HynFormRadioField<HynFormModel> | HynFormCheckboxField<HynFormModel>
);
const options = computed(() => resolveFormOptions(choiceField.value.options, props.model));

const modelValue = computed<HynFormOptionValue | undefined>({
  get: () => getFormFieldValue(props.model, props.field) as HynFormOptionValue | undefined,
  set: value => {
    setFormFieldValue(props.model, props.field, value);
  }
});

const checkboxValue = computed<HynFormCheckboxValue[]>({
  get: () => {
    const value = getFormFieldValue(props.model, props.field);
    return Array.isArray(value)
      ? (value.filter(item => typeof item === 'string' || typeof item === 'number') as HynFormCheckboxValue[])
      : [];
  },
  set: value => {
    setFormFieldValue(props.model, props.field, value);
  }
});
</script>
