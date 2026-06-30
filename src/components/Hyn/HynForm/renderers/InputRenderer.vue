<template>
  <el-input
    v-model="modelValue"
    :type="inputType"
    :placeholder="resolvedPlaceholder"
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
import { useAppI18n } from '@/utils/i18n';
import type { HynFormInputField, HynFormModel, HynFormRendererProps, HynFormTextareaField } from '../types';
import { getFormFieldValue, setFormFieldValue } from '../utils';

const props = defineProps<HynFormRendererProps>();
const { t } = useAppI18n();

const inputField = computed(
  () => props.field as HynFormInputField<HynFormModel> | HynFormTextareaField<HynFormModel>
);

const inputType = computed(() => (inputField.value.type === 'textarea' ? 'textarea' : 'text'));
const resolvedPlaceholder = computed(
  () => inputField.value.placeholder || t('app.hynForm.inputPlaceholder', { label: inputField.value.label })
);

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
  get: () => toInputValue(getFormFieldValue(props.model, props.field)),
  set: value => {
    setFormFieldValue(props.model, props.field, value);
  }
});
</script>
