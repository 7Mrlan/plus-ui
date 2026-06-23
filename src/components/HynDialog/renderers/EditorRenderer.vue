<template>
  <editor v-model="modelValue" :min-height="editorField.minHeight || 192" />
</template>

<script setup lang="ts">
import Editor from '@/components/Editor/index.vue';
import type { HynDialogEditorField, HynDialogModel, HynDialogRendererProps } from '../types';
import { getDialogFieldValue, setDialogFieldValue } from '../utils';

const props = defineProps<HynDialogRendererProps>();

const editorField = computed(() => props.field as HynDialogEditorField<HynDialogModel>);

const modelValue = computed<string>({
  get: () => String(getDialogFieldValue(props.model, props.field) ?? ''),
  set: value => {
    setDialogFieldValue(props.model, props.field, value);
  }
});
</script>
