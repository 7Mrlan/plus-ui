<template>
  <el-tree-select
    v-model="modelValue"
    :data="treeField.data"
    :props="treeField.props"
    :value-key="treeField.valueKey"
    :placeholder="resolvedPlaceholder"
    :check-strictly="treeField.checkStrictly !== false"
    :clearable="treeField.clearable !== false"
    :disabled="disabled"
  />
</template>

<script setup lang="ts">
import { useAppI18n } from '@/utils/i18n';
import type { HynFormModel, HynFormRendererProps, HynFormTreeSelectField } from '../types';
import { getFormFieldValue, setFormFieldValue } from '../utils';

const props = defineProps<HynFormRendererProps>();
const { t } = useAppI18n();

const treeField = computed(() => props.field as HynFormTreeSelectField<HynFormModel>);
const resolvedPlaceholder = computed(
  () => treeField.value.placeholder || t('app.hynForm.selectPlaceholder', { label: treeField.value.label })
);

const modelValue = computed<unknown>({
  get: () => getFormFieldValue(props.model, props.field),
  set: value => {
    setFormFieldValue(props.model, props.field, value);
  }
});
</script>
