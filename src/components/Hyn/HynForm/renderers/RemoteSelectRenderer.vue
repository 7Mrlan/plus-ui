<template>
  <hyn-remote-select
    v-model="modelValue"
    :adapter="remoteField.adapter"
    :search-param="remoteField.searchParam"
    :page-size="remoteField.pageSize || 20"
    :placeholder="resolvedPlaceholder"
    :multiple="remoteField.multiple"
    :clearable="remoteField.clearable !== false"
    :collapse-tags="remoteField.collapseTags !== false"
    :max-collapse-tags="remoteField.maxCollapseTags || 1"
    :teleported="remoteField.teleported ?? false"
    :disabled="disabled"
  />
</template>

<script setup lang="ts">
import type { HynEntityModelValue, HynEntityPageQuery } from '../../HynEntityPicker/types';
import HynRemoteSelect from '../../HynRemoteSelect/index.vue';
import { useAppI18n } from '@/utils/i18n';
import type { HynFormModel, HynFormRemoteSelectField, HynFormRendererProps } from '../types';
import { getFormFieldValue, setFormFieldValue } from '../utils';

const props = defineProps<HynFormRendererProps>();
const { t } = useAppI18n();

type RemoteSelectQuery = HynEntityPageQuery & Record<string, unknown>;

const remoteField = computed(
  () => props.field as HynFormRemoteSelectField<HynFormModel, unknown, RemoteSelectQuery>
);
const resolvedPlaceholder = computed(
  () => remoteField.value.placeholder || t('app.hynForm.selectPlaceholder', { label: remoteField.value.label })
);

const modelValue = computed<HynEntityModelValue>({
  get: () => getFormFieldValue(props.model, props.field) as HynEntityModelValue,
  set: value => {
    setFormFieldValue(props.model, props.field, value);
  }
});
</script>
