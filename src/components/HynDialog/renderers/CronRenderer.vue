<template>
  <hyn-cron-expression
    v-model="modelValue"
    :disabled="disabled"
    :placeholder="cronField.placeholder"
    :button-text="cronField.buttonText"
  />
</template>

<script setup lang="ts">
import HynCronExpression from '@/components/HynCronExpression/index.vue';
import type { HynDialogCronField, HynDialogModel, HynDialogRendererProps } from '../types';
import { getDialogFieldValue, setDialogFieldValue } from '../utils';

const props = defineProps<HynDialogRendererProps>();

const cronField = computed(() => props.field as HynDialogCronField<HynDialogModel>);

/** 将表单模型值收敛为 Cron 输入组件需要的字符串。 */
function toCronExpression(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

const modelValue = computed<string>({
  get: () => toCronExpression(getDialogFieldValue(props.model, props.field)),
  set: value => {
    setDialogFieldValue(props.model, props.field, value);
  }
});
</script>
