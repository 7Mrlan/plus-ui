<template>
  <hyn-remote-select
    v-model="modelValue"
    :adapter="remoteField.adapter"
    :search-param="remoteField.searchParam"
    :page-size="remoteField.pageSize || 20"
    :placeholder="remoteField.placeholder || `请选择${remoteField.label}`"
    :multiple="remoteField.multiple"
    :clearable="remoteField.clearable !== false"
    :collapse-tags="remoteField.collapseTags !== false"
    :max-collapse-tags="remoteField.maxCollapseTags || 1"
    :teleported="remoteField.teleported ?? false"
    :disabled="disabled"
  />
</template>

<script setup lang="ts">
import type { HynEntityModelValue, HynEntityPageQuery } from '@/components/HynEntityPicker/types';
import HynRemoteSelect from '@/components/HynRemoteSelect/index.vue';
import type { HynDialogModel, HynDialogRemoteSelectField, HynDialogRendererProps } from '../types';
import { getDialogFieldValue, setDialogFieldValue } from '../utils';

const props = defineProps<HynDialogRendererProps>();

type RemoteSelectQuery = HynEntityPageQuery & Record<string, unknown>;

const remoteField = computed(
  () => props.field as HynDialogRemoteSelectField<HynDialogModel, unknown, RemoteSelectQuery>
);

const modelValue = computed<HynEntityModelValue>({
  get: () => getDialogFieldValue(props.model, props.field) as HynEntityModelValue,
  set: value => {
    setDialogFieldValue(props.model, props.field, value);
  }
});
</script>
