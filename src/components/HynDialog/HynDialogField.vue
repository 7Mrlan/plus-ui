<template>
  <input-renderer v-if="field.type === 'input' || field.type === 'textarea'" v-bind="rendererProps" />
  <number-renderer v-else-if="field.type === 'number'" v-bind="rendererProps" />
  <select-renderer v-else-if="field.type === 'select'" v-bind="rendererProps" />
  <choice-renderer v-else-if="field.type === 'radio' || field.type === 'checkbox'" v-bind="rendererProps" />
  <switch-renderer v-else-if="field.type === 'switch'" v-bind="rendererProps" />
  <date-renderer v-else-if="field.type === 'date' || field.type === 'dateRange'" v-bind="rendererProps" />
  <tree-select-renderer v-else-if="field.type === 'treeSelect'" v-bind="rendererProps" />
  <remote-select-renderer v-else-if="field.type === 'remoteSelect'" v-bind="rendererProps" />
  <icon-select-renderer v-else-if="field.type === 'iconSelect'" v-bind="rendererProps" />
  <editor-renderer v-else-if="field.type === 'editor'" v-bind="rendererProps" />
  <image-upload-renderer v-else-if="field.type === 'imageUpload'" v-bind="rendererProps" />
  <file-upload-renderer v-else-if="field.type === 'fileUpload'" v-bind="rendererProps" />
  <display-renderer v-else-if="field.type === 'display'" v-bind="rendererProps" />
</template>

<script setup lang="ts">
import type { HynDialogField, HynDialogModel, HynDialogRendererProps } from './types';
import ChoiceRenderer from './renderers/ChoiceRenderer.vue';
import DateRenderer from './renderers/DateRenderer.vue';
import DisplayRenderer from './renderers/DisplayRenderer.vue';
import InputRenderer from './renderers/InputRenderer.vue';
import NumberRenderer from './renderers/NumberRenderer.vue';
import SelectRenderer from './renderers/SelectRenderer.vue';
import SwitchRenderer from './renderers/SwitchRenderer.vue';

const EditorRenderer = defineAsyncComponent(() => import('./renderers/EditorRenderer.vue'));
const FileUploadRenderer = defineAsyncComponent(() => import('./renderers/FileUploadRenderer.vue'));
const IconSelectRenderer = defineAsyncComponent(() => import('./renderers/IconSelectRenderer.vue'));
const ImageUploadRenderer = defineAsyncComponent(() => import('./renderers/ImageUploadRenderer.vue'));
const RemoteSelectRenderer = defineAsyncComponent(() => import('./renderers/RemoteSelectRenderer.vue'));
const TreeSelectRenderer = defineAsyncComponent(() => import('./renderers/TreeSelectRenderer.vue'));

const props = defineProps<{
  field: HynDialogField;
  model: HynDialogModel;
  disabled: boolean;
}>();

const rendererProps = computed<HynDialogRendererProps>(() => ({
  field: props.field,
  model: props.model,
  disabled: props.disabled
}));
</script>
