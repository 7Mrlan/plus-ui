<template>
  <hyn-cron-expression
    v-model="modelValue"
    :disabled="disabled"
    :placeholder="cronField.placeholder"
    :button-text="cronField.buttonText"
  />
</template>

<script setup lang="ts">
import HynCronExpression from '../../HynCronExpression/index.vue';
import type { HynFormCronField, HynFormModel, HynFormRendererProps } from '../types';
import { getFormFieldValue, setFormFieldValue } from '../utils';

const props = defineProps<HynFormRendererProps>();

const cronField = computed(() => props.field as HynFormCronField<HynFormModel>);

/** 将表单模型值收敛为 Cron 输入组件需要的字符串。 */
function toCronExpression(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

const modelValue = computed<string>({
  get: () => toCronExpression(getFormFieldValue(props.model, props.field)),
  set: value => {
    setFormFieldValue(props.model, props.field, value);
  }
});
</script>
