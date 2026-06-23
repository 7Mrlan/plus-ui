<template>
  <icon-select v-model="modelValue" />
</template>

<script setup lang="ts">
import IconSelect from '@/components/IconSelect/index.vue';
import type { HynDialogModel, HynDialogRendererProps } from '../types';
import { getDialogFieldValue, setDialogFieldValue } from '../utils';

const props = defineProps<HynDialogRendererProps>();

const modelValue = computed<string>({
  get: () => String(getDialogFieldValue(props.model, props.field) ?? ''),
  set: value => {
    setDialogFieldValue(props.model, props.field, value);
  }
});
</script>
