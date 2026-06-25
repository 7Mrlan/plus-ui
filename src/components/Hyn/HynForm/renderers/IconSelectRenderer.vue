<template>
  <icon-select v-model="modelValue" />
</template>

<script setup lang="ts">
import IconSelect from '@/components/IconSelect/index.vue';
import type { HynFormModel, HynFormRendererProps } from '../types';
import { getFormFieldValue, setFormFieldValue } from '../utils';

const props = defineProps<HynFormRendererProps>();

const modelValue = computed<string>({
  get: () => String(getFormFieldValue(props.model, props.field) ?? ''),
  set: value => {
    setFormFieldValue(props.model, props.field, value);
  }
});
</script>
