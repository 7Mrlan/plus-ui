<template>
  <editor v-model="modelValue" :min-height="editorField.minHeight || 192" />
</template>

<script setup lang="ts">
import Editor from '@/components/Editor/index.vue';
import type { HynFormEditorField, HynFormModel, HynFormRendererProps } from '../types';
import { getFormFieldValue, setFormFieldValue } from '../utils';

const props = defineProps<HynFormRendererProps>();

const editorField = computed(() => props.field as HynFormEditorField<HynFormModel>);

const modelValue = computed<string>({
  get: () => String(getFormFieldValue(props.model, props.field) ?? ''),
  set: value => {
    setFormFieldValue(props.model, props.field, value);
  }
});
</script>
