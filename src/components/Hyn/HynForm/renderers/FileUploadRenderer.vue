<template>
  <file-upload
    v-model="modelValue"
    :limit="fileField.limit || 1"
    :file-size="fileField.fileSize || 5"
    :file-type="fileField.fileType"
  />
</template>

<script setup lang="ts">
import FileUpload from '@/components/FileUpload/index.vue';
import type { HynFormFileUploadField, HynFormModel, HynFormRendererProps } from '../types';
import { getFormFieldValue, setFormFieldValue } from '../utils';

const props = defineProps<HynFormRendererProps>();

const fileField = computed(() => props.field as HynFormFileUploadField<HynFormModel>);

const modelValue = computed<unknown>({
  get: () => getFormFieldValue(props.model, props.field),
  set: value => {
    setFormFieldValue(props.model, props.field, value);
  }
});
</script>
