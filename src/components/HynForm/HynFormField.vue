<template>
  <component :is="rendererComponent" v-bind="rendererProps" />
</template>

<script setup lang="ts">
import type { Component } from 'vue';
import ChoiceRenderer from '@/components/HynDialog/renderers/ChoiceRenderer.vue';
import CronRenderer from '@/components/HynDialog/renderers/CronRenderer.vue';
import DateRenderer from '@/components/HynDialog/renderers/DateRenderer.vue';
import DisplayRenderer from '@/components/HynDialog/renderers/DisplayRenderer.vue';
import InputRenderer from '@/components/HynDialog/renderers/InputRenderer.vue';
import NumberRenderer from '@/components/HynDialog/renderers/NumberRenderer.vue';
import SelectRenderer from '@/components/HynDialog/renderers/SelectRenderer.vue';
import SwitchRenderer from '@/components/HynDialog/renderers/SwitchRenderer.vue';
import type { HynFormField, HynFormModel, HynFormRendererProps } from './types';

const EditorRenderer = defineAsyncComponent(() => import('@/components/HynDialog/renderers/EditorRenderer.vue'));
const FileUploadRenderer = defineAsyncComponent(() => import('@/components/HynDialog/renderers/FileUploadRenderer.vue'));
const IconSelectRenderer = defineAsyncComponent(() => import('@/components/HynDialog/renderers/IconSelectRenderer.vue'));
const ImageUploadRenderer = defineAsyncComponent(() => import('@/components/HynDialog/renderers/ImageUploadRenderer.vue'));
const RemoteSelectRenderer = defineAsyncComponent(() => import('@/components/HynDialog/renderers/RemoteSelectRenderer.vue'));
const TreeSelectRenderer = defineAsyncComponent(() => import('@/components/HynDialog/renderers/TreeSelectRenderer.vue'));

const props = defineProps<{
  field: HynFormField;
  model: HynFormModel;
  disabled: boolean;
}>();

const rendererMap: Record<HynFormField['type'], Component> = {
  input: InputRenderer,
  textarea: InputRenderer,
  number: NumberRenderer,
  select: SelectRenderer,
  radio: ChoiceRenderer,
  checkbox: ChoiceRenderer,
  switch: SwitchRenderer,
  date: DateRenderer,
  dateRange: DateRenderer,
  treeSelect: TreeSelectRenderer,
  remoteSelect: RemoteSelectRenderer,
  iconSelect: IconSelectRenderer,
  editor: EditorRenderer,
  imageUpload: ImageUploadRenderer,
  fileUpload: FileUploadRenderer,
  cron: CronRenderer,
  display: DisplayRenderer,
  slot: DisplayRenderer
};

const rendererComponent = computed(() => rendererMap[props.field.type]);
const rendererProps = computed<HynFormRendererProps>(() => ({
  field: props.field,
  model: props.model,
  disabled: props.disabled
}));
</script>
