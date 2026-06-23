<template>
  <image-upload
    v-model="modelValue"
    :limit="imageField.limit || 1"
    :file-size="imageField.fileSize || 2"
    :file-type="imageField.fileType || ['png', 'jpg', 'jpeg']"
    :upload-extra-data="imageField.uploadExtraData"
  />
</template>

<script setup lang="ts">
import ImageUpload from '@/components/ImageUpload/index.vue';
import type { HynDialogImageUploadField, HynDialogModel, HynDialogRendererProps } from '../types';
import { getDialogFieldValue, setDialogFieldValue } from '../utils';

const props = defineProps<HynDialogRendererProps>();

const imageField = computed(() => props.field as HynDialogImageUploadField<HynDialogModel>);

const modelValue = computed<unknown>({
  get: () => getDialogFieldValue(props.model, props.field),
  set: value => {
    setDialogFieldValue(props.model, props.field, value);
  }
});
</script>
