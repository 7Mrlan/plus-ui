<template>
  <el-input
    v-model="modelValue"
    :type="inputType"
    :placeholder="inputField.placeholder || `请输入${inputField.label}`"
    :clearable="inputField.type === 'input' ? inputField.clearable !== false : false"
    :maxlength="inputField.maxlength"
    :show-password="inputField.type === 'input' ? inputField.showPassword : false"
    :autocomplete="inputField.type === 'input' ? inputField.autocomplete : undefined"
    :name="inputField.type === 'input' ? inputField.name : undefined"
    :readonly="inputField.type === 'input' ? inputField.readonly : false"
    :rows="inputField.type === 'textarea' ? inputField.rows || 3 : undefined"
    :show-word-limit="inputField.type === 'textarea' ? inputField.showWordLimit : false"
    :disabled="disabled"
  />
</template>

<script setup lang="ts">
import type { HynDialogInputField, HynDialogModel, HynDialogRendererProps, HynDialogTextareaField } from '../types';
import { getDialogFieldValue, setDialogFieldValue } from '../utils';

const props = defineProps<HynDialogRendererProps>();

const inputField = computed(
  () => props.field as HynDialogInputField<HynDialogModel> | HynDialogTextareaField<HynDialogModel>
);

const inputType = computed(() => (inputField.value.type === 'textarea' ? 'textarea' : 'text'));

/**
 * 将未知模型值收窄为 Element Plus Input 可接收的值。
 */
function toInputValue(value: unknown): string | number | undefined {
  if (typeof value === 'string' || typeof value === 'number') {
    return value;
  }
  if (value === undefined || value === null) {
    return undefined;
  }
  return String(value);
}

const modelValue = computed<string | number | undefined>({
  get: () => toInputValue(getDialogFieldValue(props.model, props.field)),
  set: value => {
    setDialogFieldValue(props.model, props.field, value);
  }
});
</script>
