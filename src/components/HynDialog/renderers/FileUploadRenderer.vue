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
import type { HynDialogFileUploadField, HynDialogModel, HynDialogRendererProps } from '../types';
import { getDialogFieldValue, setDialogFieldValue } from '../utils';

const props = defineProps<HynDialogRendererProps>();

const fileField = computed(() => props.field as HynDialogFileUploadField<HynDialogModel>);

const modelValue = computed<unknown>({
  get: () => getDialogFieldValue(props.model, props.field),
  set: value => {
    setDialogFieldValue(props.model, props.field, value);
  }
});
</script>
