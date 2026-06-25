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
import type { HynFormImageUploadField, HynFormModel, HynFormRendererProps } from '../types';
import { getFormFieldValue, setFormFieldValue } from '../utils';

const props = defineProps<HynFormRendererProps>();

const imageField = computed(() => props.field as HynFormImageUploadField<HynFormModel>);

const modelValue = computed<unknown>({
  get: () => getFormFieldValue(props.model, props.field),
  set: value => {
    setFormFieldValue(props.model, props.field, value);
  }
});
</script>
