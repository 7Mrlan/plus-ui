<template>
  <hyn-form-field :field="field" :model="model" :disabled="disabled" />
</template>

<script setup lang="ts">
import HynFormField from '@/components/HynForm/HynFormField.vue';
import type { HynDialogField, HynDialogModel } from './types';

defineProps<{
  field: HynDialogField;
  model: HynDialogModel;
  disabled: boolean;
}>();
</script>
